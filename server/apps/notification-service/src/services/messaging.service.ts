import { Injectable, Logger, Inject } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { NotificationProviderInterface, DeliveryResult } from '../providers/interfaces/notification-provider.interface';
import { TemplateService } from './template.service';
import { SubscriptionService } from './subscription.service';
import {
    Notification,
    NotificationStatus,
    NotificationPriority
} from '../entities/notification.entity';
import { Template } from '../entities/template.entity';
import { Subscription } from '../entities/subscription.entity';

export interface SendNotificationRequest {
    userId: string;
    templateId: string;
    channels: string[];
    variables?: Record<string, any>;
    priority?: NotificationPriority;
    scheduledFor?: Date;
    metadata?: Record<string, any>;
}

export interface BulkNotificationRequest {
    userIds: string[];
    templateId: string;
    channels: string[];
    variables?: Record<string, any>;
    priority?: NotificationPriority;
    scheduledFor?: Date;
    metadata?: Record<string, any>;
}

@Injectable()
export class MessagingService {
    private readonly logger = new Logger(MessagingService.name);
    private readonly providers = new Map<string, NotificationProviderInterface>();

    constructor(
        @InjectModel(Notification.name) private notificationModel: Model<Notification>,
        @Inject(CACHE_MANAGER) private cacheManager: Cache,
        private templateService: TemplateService,
        private subscriptionService: SubscriptionService,
    ) { }

    registerProvider(channel: string, provider: NotificationProviderInterface): void {
        this.providers.set(channel, provider);
        this.logger.log(`Registered ${channel} provider: ${provider.constructor.name}`);
    }

    async sendNotification(request: SendNotificationRequest): Promise<{
        notificationId: string;
        results: DeliveryResult[];
    }> {
        try {
            // Get user subscription preferences
            const subscription = await this.subscriptionService.getSubscription(request.userId);

            // Filter channels based on user preferences
            const allowedChannels = this.filterChannelsByPreferences(request.channels, subscription);

            if (allowedChannels.length === 0) {
                this.logger.warn(`No allowed channels for user ${request.userId}`);
                return {
                    notificationId: null,
                    results: [],
                };
            }

            // Get and render template
            const template = await this.templateService.getTemplate(request.templateId);
            const renderedContent = await this.templateService.renderTemplate(
                request.templateId,
                request.variables || {}
            );

            // Get the first allowed channel for the required field
            const primaryChannel = allowedChannels[0];
            
            // Get recipient info for the primary channel (with fallback to metadata)
            const fallbackData = request.metadata || request.variables;
            const recipientAddress = await this.getRecipientForChannel(request.userId, primaryChannel, fallbackData);
            
            // Create notification record
            const notification = new this.notificationModel({
                userId: request.userId,
                templateId: request.templateId,
                channel: primaryChannel, // Required field - singular channel
                channels: allowedChannels, // Plural for backward compatibility
                content: renderedContent.content, // Required field
                subject: renderedContent.subject,
                recipient: this.buildRecipientObject(recipientAddress, primaryChannel), // Required field
                variables: request.variables,
                priority: request.priority || NotificationPriority.MEDIUM,
                scheduledFor: request.scheduledFor || new Date(),
                status: NotificationStatus.PENDING,
                metadata: request.metadata,
                createdAt: new Date(),
            });

            const savedNotification = await notification.save();

            // Send to each channel
            const results: DeliveryResult[] = [];

            for (const channel of allowedChannels) {
                const provider = this.providers.get(channel);
                if (!provider) {
                    this.logger.warn(`No provider found for channel: ${channel}`);
                    results.push({
                        notificationId: savedNotification._id.toString(),
                        success: false,
                        error: `No provider for channel: ${channel}`,
                        channel,
                    });
                    continue;
                }

                try {
                    const fallbackData = request.metadata || request.variables;
                    const result = await provider.send({
                        recipient: await this.getRecipientForChannel(request.userId, channel, fallbackData),
                        subject: renderedContent.subject,
                        content: renderedContent.content,
                        metadata: {
                            notificationId: savedNotification._id.toString(),
                            userId: request.userId,
                            templateId: request.templateId,
                            ...request.metadata,
                        },
                    });

                    results.push({
                        notificationId: savedNotification._id.toString(),
                        success: result.success,
                        messageId: result.messageId,
                        error: result.error,
                        channel,
                        deliveredAt: result.success ? new Date() : undefined,
                    });

                    // Update notification with delivery result
                    await this.updateNotificationDelivery(
                        savedNotification._id.toString(),
                        channel,
                        result
                    );

                } catch (error) {
                    this.logger.error(`Failed to send via ${channel}:`, error);
                    results.push({
                        notificationId: savedNotification._id.toString(),
                        success: false,
                        error: error.message,
                        channel,
                    });
                }
            }

            // Update overall notification status
            const allSuccessful = results.every(r => r.success);
            const anySuccessful = results.some(r => r.success);

            let status = NotificationStatus.FAILED;
            if (allSuccessful) {
                status = NotificationStatus.DELIVERED;
            } else if (anySuccessful) {
                status = NotificationStatus.PARTIALLY_DELIVERED;
            }

            await this.notificationModel.findByIdAndUpdate(savedNotification._id, {
                status,
                deliveredAt: anySuccessful ? new Date() : undefined,
                updatedAt: new Date(),
            });

            return {
                notificationId: savedNotification._id.toString(),
                results,
            };

        } catch (error) {
            this.logger.error('Failed to send notification:', error);
            throw error;
        }
    }

    async sendBulkNotifications(request: BulkNotificationRequest): Promise<{
        results: Array<{
            userId: string;
            notificationId?: string;
            success: boolean;
            error?: string;
            deliveryResults?: DeliveryResult[];
        }>;
    }> {
        const results = [];

        // Process in batches to avoid overwhelming the system
        const batchSize = 50;

        for (let i = 0; i < request.userIds.length; i += batchSize) {
            const batch = request.userIds.slice(i, i + batchSize);
            const batchPromises = batch.map(async (userId) => {
                try {
                    const result = await this.sendNotification({
                        ...request,
                        userId,
                    });

                    return {
                        userId,
                        notificationId: result.notificationId,
                        success: true,
                        deliveryResults: result.results,
                    };
                } catch (error) {
                    this.logger.error(`Failed to send notification to user ${userId}:`, error);
                    return {
                        userId,
                        success: false,
                        error: error.message,
                    };
                }
            });

            const batchResults = await Promise.all(batchPromises);
            results.push(...batchResults);

            // Add delay between batches
            if (i + batchSize < request.userIds.length) {
                await new Promise(resolve => setTimeout(resolve, 1000));
            }
        }

        return { results };
    }

    async getNotificationStatus(notificationId: string): Promise<{
        notification: Notification;
        deliveryStatus: Record<string, any>;
    }> {
        const notification = await this.notificationModel.findById(notificationId);
        if (!notification) {
            throw new Error('Notification not found');
        }

        // Get delivery status from providers
        const deliveryStatus = {};

        for (const channel of notification.channels) {
            const provider = this.providers.get(channel);
            if (provider && provider.getDeliveryStatus) {
                try {
                    const channelDelivery = notification.deliveryResults?.find(
                        r => r.channel === channel
                    );

                    if (channelDelivery?.messageId) {
                        deliveryStatus[channel] = await provider.getDeliveryStatus(
                            channelDelivery.messageId
                        );
                    }
                } catch (error) {
                    this.logger.warn(`Failed to get delivery status for ${channel}:`, error);
                    deliveryStatus[channel] = { error: error.message };
                }
            }
        }

        return {
            notification,
            deliveryStatus,
        };
    }

    async retryFailedNotification(notificationId: string, channels?: string[]): Promise<{
        success: boolean;
        results: DeliveryResult[];
    }> {
        const notification = await this.notificationModel.findById(notificationId);
        if (!notification) {
            throw new Error('Notification not found');
        }

        // Determine which channels to retry
        const channelsToRetry = channels || notification.channels.filter(channel => {
            const deliveryResult = notification.deliveryResults?.find(r => r.channel === channel);
            return !deliveryResult?.success;
        });

        if (channelsToRetry.length === 0) {
            return {
                success: true,
                results: [],
            };
        }

        // Re-render template with original variables
        const renderedContent = await this.templateService.renderTemplate(
            notification.templateId,
            notification.variables || {}
        );

        const results: DeliveryResult[] = [];

        for (const channel of channelsToRetry) {
            const provider = this.providers.get(channel);
            if (!provider) {
                results.push({
                    notificationId,
                    success: false,
                    error: `No provider for channel: ${channel}`,
                    channel,
                });
                continue;
            }

            try {
                const result = await provider.send({
                    recipient: await this.getRecipientForChannel(notification.userId, channel),
                    subject: renderedContent.subject,
                    content: renderedContent.content,
                    metadata: {
                        notificationId,
                        userId: notification.userId,
                        templateId: notification.templateId,
                        retry: true,
                        ...notification.metadata,
                    },
                });

                results.push({
                    notificationId,
                    success: result.success,
                    messageId: result.messageId,
                    error: result.error,
                    channel,
                    deliveredAt: result.success ? new Date() : undefined,
                });

                // Update notification with retry result
                await this.updateNotificationDelivery(notificationId, channel, result);

            } catch (error) {
                this.logger.error(`Failed to retry ${channel}:`, error);
                results.push({
                    notificationId,
                    success: false,
                    error: error.message,
                    channel,
                });
            }
        }

        // Update notification status
        const allOriginalResults = notification.deliveryResults || [];
        const updatedResults = [...allOriginalResults];

        // Update or add retry results
        results.forEach(retryResult => {
            const existingIndex = updatedResults.findIndex(r => r.channel === retryResult.channel);
            if (existingIndex >= 0) {
                updatedResults[existingIndex] = retryResult;
            } else {
                updatedResults.push(retryResult);
            }
        });

        const allSuccessful = updatedResults.every(r => r.success);
        const anySuccessful = updatedResults.some(r => r.success);

        let status = NotificationStatus.FAILED;
        if (allSuccessful) {
            status = NotificationStatus.DELIVERED;
        } else if (anySuccessful) {
            status = NotificationStatus.PARTIALLY_DELIVERED;
        }

        await this.notificationModel.findByIdAndUpdate(notificationId, {
            status,
            deliveryResults: updatedResults,
            deliveredAt: anySuccessful ? new Date() : undefined,
            updatedAt: new Date(),
        });

        return {
            success: results.some(r => r.success),
            results,
        };
    }

    private filterChannelsByPreferences(
        requestedChannels: string[],
        subscription: Subscription | null
    ): string[] {
        if (!subscription) {
            // If no subscription found, allow all channels
            return requestedChannels;
        }

        return requestedChannels.filter(channel => {
            const channelPreference = subscription.channels.find(c => c.channel === channel);
            return channelPreference?.enabled !== false;
        });
    }

    private async getRecipientForChannel(userId: string, channel: string, fallbackData?: any): Promise<string> {
        // Get recipient information from cache or subscription service
        const cacheKey = `recipient:${userId}:${channel}`;
        const cached = await this.cacheManager.get<string>(cacheKey);

        if (cached) {
            return cached;
        }

        // Try to get from subscription first
        try {
            const subscription = await this.subscriptionService.getSubscription(userId);
            
            if (subscription) {
                let address: string;
                switch (channel) {
                    case 'email':
                        address = subscription.email;
                        break;
                    case 'sms':
                        address = subscription.phoneNumber;
                        break;
                    case 'push':
                        address = subscription.pushToken;
                        break;
                    case 'in-app':
                        address = userId; // For in-app notifications, use userId
                        break;
                    default:
                        throw new Error(`Unsupported channel: ${channel}`);
                }

                if (address) {
                    // Cache for 1 hour
                    await this.cacheManager.set(cacheKey, address, 3600);
                    return address;
                }
            }
        } catch (error) {
            this.logger.warn(`Could not get subscription for user ${userId}, trying fallback: ${error.message}`);
        }

        // Fallback: try to get from variables/metadata if provided
        if (fallbackData) {
            if (channel === 'email' && fallbackData.email) {
                await this.cacheManager.set(cacheKey, fallbackData.email, 3600);
                return fallbackData.email;
            }
            if (channel === 'sms' && fallbackData.phoneNumber) {
                await this.cacheManager.set(cacheKey, fallbackData.phoneNumber, 3600);
                return fallbackData.phoneNumber;
            }
        }

        // If in-app, we can use userId as fallback
        if (channel === 'in-app') {
            return userId;
        }

        throw new Error(`No ${channel} address found for user: ${userId} and no fallback data provided`);
    }

    private async updateNotificationDelivery(
        notificationId: string,
        channel: string,
        result: any
    ): Promise<void> {
        const deliveryResult = {
            channel,
            success: result.success,
            messageId: result.messageId,
            error: result.error,
            deliveredAt: result.success ? new Date() : undefined,
        };

        await this.notificationModel.findByIdAndUpdate(
            notificationId,
            {
                $push: { deliveryResults: deliveryResult },
                updatedAt: new Date(),
            }
        );
    }

    async sendTestMessage(
        channel: string,
        recipient: string,
        subject?: string,
        content?: string
    ): Promise<any> {
        const provider = this.providers.get(channel);
        
        if (!provider) {
            throw new Error(`Provider not found for channel: ${channel}`);
        }

        const testContent = content || `This is a test ${channel} notification from AgriManager. If you received this, your ${channel} configuration is working correctly!`;
        const testSubject = subject || 'AgriManager Test Notification';

        try {
            const message = {
                recipient,
                subject: testSubject,
                content: testContent,
            };

            const result = await provider.send(message);
            
            this.logger.log(`Test ${channel} sent to ${recipient}: ${result.success ? 'SUCCESS' : 'FAILED'}`);
            
            return result;
        } catch (error) {
            this.logger.error(`Failed to send test ${channel}:`, error);
            throw error;
        }
    }

    async getProviderStatus(): Promise<Record<string, any>> {
        const status = {};

        for (const [channel, provider] of this.providers.entries()) {
            try {
                if (provider.getStatus) {
                    status[channel] = await provider.getStatus();
                } else {
                    status[channel] = { available: true, configured: true };
                }
            } catch (error) {
                status[channel] = {
                    available: false,
                    error: error.message
                };
            }
        }

        return status;
    }

    getRegisteredProviders(): string[] {
        return Array.from(this.providers.keys());
    }

    private buildRecipientObject(recipientAddress: string, channel: string): any {
        const recipient: any = { userId: '' };
        
        if (channel === 'email') {
            recipient.email = recipientAddress;
        } else if (channel === 'sms') {
            recipient.phoneNumber = recipientAddress;
        } else if (channel === 'push') {
            recipient.pushToken = recipientAddress;
        }
        
        return recipient;
    }
}