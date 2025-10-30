import { Injectable, Logger, Inject } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { Notification, NotificationStatus } from '../entities/notification.entity';
import { Template } from '../entities/template.entity';
import { Subscription } from '../entities/subscription.entity';
import { TemplateService } from './template.service';
import {
    IEmailProvider,
    ISMSProvider,
    IPushProvider,
    IInAppProvider,
    EmailMessage,
    SMSMessage,
    PushMessage,
    InAppMessage,
    NotificationResult,
    NotificationProviderInterface
} from '../providers/interfaces/notification-provider.interface';
import { SMTPEmailProvider } from '../providers/email/smtp-email.provider';
import { SMS_PROVIDER } from '../providers/sms/sms-provider.token';
import { ConsolePushProvider } from '../providers/push/console-push.provider';
import { DatabaseInAppProvider } from '../providers/in-app/database-in-app.provider';

@Injectable()
export class NotificationDeliveryService {
    private readonly logger = new Logger(NotificationDeliveryService.name);

    constructor(
        @InjectModel(Notification.name) private notificationModel: Model<Notification>,
        @InjectModel(Template.name) private templateModel: Model<Template>,
        @InjectModel(Subscription.name) private subscriptionModel: Model<Subscription>,
        @Inject(CACHE_MANAGER) private cacheManager: Cache,
        private templateService: TemplateService,
        private emailProvider: SMTPEmailProvider,
        @Inject(SMS_PROVIDER) private smsProvider: NotificationProviderInterface & ISMSProvider,
        private pushProvider: ConsolePushProvider,
        private inAppProvider: DatabaseInAppProvider,
    ) { }

    async processNotification(notificationId: string): Promise<NotificationResult> {
        try {
            const notification = await this.notificationModel.findById(notificationId);

            if (!notification) {
                throw new Error(`Notification ${notificationId} not found`);
            }

            if (notification.status !== NotificationStatus.PENDING) {
                throw new Error(`Notification ${notificationId} is not pending`);
            }

            // Check if notification is expired
            if (notification.isExpired) {
                await this.updateNotificationStatus(notification, NotificationStatus.CANCELLED, 'Notification expired');
                return { success: false, error: 'Notification expired' };
            }

            // Check if notification is scheduled for future
            if (notification.isScheduled) {
                this.logger.log(`Notification ${notificationId} is scheduled for ${notification.scheduledAt}`);
                return { success: false, error: 'Notification is scheduled for future delivery' };
            }

            // Get user subscription to check preferences
            const subscription = await this.subscriptionModel.findOne({ userId: notification.userId });

            if (!subscription || !subscription.isActive) {
                await this.updateNotificationStatus(notification, NotificationStatus.CANCELLED, 'User not subscribed');
                return { success: false, error: 'User not subscribed' };
            }

            // Check if user is subscribed to this channel
            if (!subscription.isChannelEnabled(notification.channel as any)) {
                await this.updateNotificationStatus(notification, NotificationStatus.CANCELLED, 'User not subscribed to channel');
                return { success: false, error: 'User not subscribed to channel' };
            }

            // Check quiet hours
            if (this.isInQuietHours(subscription, notification.channel as any)) {
                this.logger.log(`Notification ${notificationId} delayed due to quiet hours`);
                return { success: false, error: 'Notification delayed due to quiet hours' };
            }

            // Prepare message content
            let subject = notification.subject;
            let content = notification.content;

            // If template is specified, render it
            if (notification.templateId) {
                try {
                    const rendered = await this.templateService.renderTemplate(
                        notification.templateId,
                        notification.variables
                    );
                    subject = rendered.subject || subject;
                    content = rendered.content;
                } catch (error) {
                    this.logger.error(`Failed to render template ${notification.templateId}:`, error);
                    await this.updateNotificationStatus(notification, NotificationStatus.FAILED, `Template rendering failed: ${error.message}`);
                    return { success: false, error: `Template rendering failed: ${error.message}` };
                }
            }

            // Update notification status to sent
            await this.updateNotificationStatus(notification, NotificationStatus.SENT);

            // Send notification based on channel
            let result: NotificationResult;

            switch (notification.channel) {
                case 'email':
                    result = await this.sendEmailNotification(notification, subject, content);
                    break;
                case 'sms':
                    result = await this.sendSMSNotification(notification, content);
                    break;
                case 'push':
                    result = await this.sendPushNotification(notification, subject, content);
                    break;
                case 'in_app':
                    result = await this.sendInAppNotification(notification, subject, content);
                    break;
                default:
                    throw new Error(`Unsupported notification channel: ${notification.channel}`);
            }

            // Update notification status based on result
            if (result.success) {
                await this.updateNotificationStatus(
                    notification,
                    NotificationStatus.DELIVERED,
                    undefined,
                    result.messageId,
                    result.metadata
                );
                this.logger.log(`Notification ${notificationId} delivered successfully via ${notification.channel}`);
            } else {
                await this.updateNotificationStatus(notification, NotificationStatus.FAILED, result.error);
                this.logger.error(`Notification ${notificationId} delivery failed:`, result.error);
            }

            return result;
        } catch (error) {
            this.logger.error(`Error processing notification ${notificationId}:`, error);

            try {
                const notification = await this.notificationModel.findById(notificationId);
                if (notification) {
                    await this.updateNotificationStatus(notification, NotificationStatus.FAILED, error.message);
                }
            } catch (updateError) {
                this.logger.error(`Failed to update notification status:`, updateError);
            }

            return { success: false, error: error.message };
        }
    }

    private async sendEmailNotification(
        notification: Notification,
        subject: string,
        content: string
    ): Promise<NotificationResult> {
        if (!notification.recipient.email) {
            return { success: false, error: 'No email address provided' };
        }

        const message: EmailMessage = {
            to: notification.recipient.email,
            subject: subject || 'Notification',
            content,
        };

        return this.emailProvider.sendEmail(message);
    }

    private async sendSMSNotification(
        notification: Notification,
        content: string
    ): Promise<NotificationResult> {
        if (!notification.recipient.phoneNumber) {
            return { success: false, error: 'No phone number provided' };
        }

        const message: SMSMessage = {
            to: notification.recipient.phoneNumber,
            content,
        };

        return this.smsProvider.sendSMS(message);
    }

    private async sendPushNotification(
        notification: Notification,
        title: string,
        content: string
    ): Promise<NotificationResult> {
        if (!notification.recipient.pushToken) {
            return { success: false, error: 'No push token provided' };
        }

        const message: PushMessage = {
            token: notification.recipient.pushToken,
            title: title || 'Notification',
            body: content,
            data: notification.variables,
        };

        return this.pushProvider.sendPush(message);
    }

    private async sendInAppNotification(
        notification: Notification,
        title: string,
        content: string
    ): Promise<NotificationResult> {
        const message: InAppMessage = {
            userId: notification.userId,
            title: title || 'Notification',
            content,
            data: notification.variables,
        };

        return this.inAppProvider.sendInApp(message);
    }

    private async updateNotificationStatus(
        notification: Notification,
        status: NotificationStatus,
        errorMessage?: string,
        messageId?: string,
        metadata?: Record<string, any>
    ): Promise<void> {
        notification.status = status;

        switch (status) {
            case NotificationStatus.SENT:
                notification.sentAt = new Date();
                break;
            case NotificationStatus.DELIVERED:
                notification.deliveredAt = new Date();
                if (messageId) {
                    notification.metadata = { ...notification.metadata, messageId };
                }
                if (metadata) {
                    notification.metadata = { ...notification.metadata, ...metadata };
                }
                break;
            case NotificationStatus.FAILED:
                notification.failedAt = new Date();
                notification.retryCount += 1;
                if (errorMessage) {
                    notification.errorMessage = errorMessage;
                }
                break;
            case NotificationStatus.CANCELLED:
                if (errorMessage) {
                    notification.errorMessage = errorMessage;
                }
                break;
        }

        await notification.save();

        // Clear user cache
        await this.cacheManager.del(`notifications-user-${notification.userId}`);
    }

    private isInQuietHours(subscription: Subscription, channel: string): boolean {
        const preference = subscription.preferences.find(p => p.channel === channel);

        if (!preference || !preference.quietHours || !preference.quietHours.enabled) {
            return false;
        }

        const now = new Date();
        const currentTime = now.toTimeString().substring(0, 5); // HH:MM format

        const { startTime, endTime } = preference.quietHours;

        if (!startTime || !endTime) {
            return false;
        }

        // Simple time comparison (doesn't handle timezone conversion)
        if (startTime <= endTime) {
            // Same day quiet hours (e.g., 22:00 to 08:00 next day)
            return currentTime >= startTime && currentTime <= endTime;
        } else {
            // Overnight quiet hours (e.g., 22:00 to 08:00 next day)
            return currentTime >= startTime || currentTime <= endTime;
        }
    }

    async processPendingNotifications(limit: number = 100): Promise<{
        processed: number;
        successful: number;
        failed: number;
    }> {
        const pendingNotifications = await this.notificationModel
            .find({
                status: NotificationStatus.PENDING,
                $or: [
                    { scheduledAt: { $exists: false } },
                    { scheduledAt: { $lte: new Date() } }
                ]
            })
            .sort({ priority: -1, createdAt: 1 })
            .limit(limit);

        let successful = 0;
        let failed = 0;

        for (const notification of pendingNotifications) {
            try {
                const result = await this.processNotification(notification.id);
                if (result.success) {
                    successful++;
                } else {
                    failed++;
                }
            } catch (error) {
                this.logger.error(`Error processing notification ${notification.id}:`, error);
                failed++;
            }
        }

        this.logger.log(`Processed ${pendingNotifications.length} notifications: ${successful} successful, ${failed} failed`);

        return {
            processed: pendingNotifications.length,
            successful,
            failed,
        };
    }

    async retryFailedNotifications(limit: number = 50): Promise<{
        processed: number;
        successful: number;
        failed: number;
    }> {
        const failedNotifications = await this.notificationModel
            .find({
                status: NotificationStatus.FAILED,
                retryCount: { $lt: 3 }, // Max 3 retries
            })
            .sort({ failedAt: 1 })
            .limit(limit);

        let successful = 0;
        let failed = 0;

        for (const notification of failedNotifications) {
            try {
                // Reset status to pending for retry
                notification.status = NotificationStatus.PENDING;
                notification.errorMessage = undefined;
                await notification.save();

                const result = await this.processNotification(notification.id);
                if (result.success) {
                    successful++;
                } else {
                    failed++;
                }
            } catch (error) {
                this.logger.error(`Error retrying notification ${notification.id}:`, error);
                failed++;
            }
        }

        this.logger.log(`Retried ${failedNotifications.length} failed notifications: ${successful} successful, ${failed} failed`);

        return {
            processed: failedNotifications.length,
            successful,
            failed,
        };
    }
}
