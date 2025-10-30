import { Injectable, NotFoundException, Inject } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import {
    Notification,
    NotificationStatus,
    NotificationPriority
} from '../entities/notification.entity';
import { Template } from '../entities/template.entity';
import { Subscription } from '../entities/subscription.entity';
import { CreateNotification, BulkNotification } from '../schemas/notification.schema';

@Injectable()
export class NotificationService {
    constructor(
        @InjectModel(Notification.name) private notificationModel: Model<Notification>,
        @InjectModel(Template.name) private templateModel: Model<Template>,
        @InjectModel(Subscription.name) private subscriptionModel: Model<Subscription>,
        @Inject(CACHE_MANAGER) private cacheManager: Cache,
    ) { }

    async create(createNotificationData: CreateNotification): Promise<Notification> {
        // If template is specified, validate it exists
        if (createNotificationData.templateId) {
            const template = await this.templateModel.findById(createNotificationData.templateId);
            if (!template) {
                throw new NotFoundException(`Template with ID ${createNotificationData.templateId} not found`);
            }
        }

        const notification = new this.notificationModel(createNotificationData);
        return notification.save();
    }

    async findAll(
        page: number = 1,
        limit: number = 10,
        userId?: string,
        channel?: string,
        status?: NotificationStatus,
        priority?: NotificationPriority,
        startDate?: Date,
        endDate?: Date,
    ): Promise<{ data: Notification[]; total: number; page: number; limit: number }> {
        const filter: any = {};

        if (userId) {
            filter.userId = userId;
        }

        if (channel) {
            filter.channel = channel;
        }

        if (status) {
            filter.status = status;
        }

        if (priority) {
            filter.priority = priority;
        }

        if (startDate || endDate) {
            filter.createdAt = {};
            if (startDate) filter.createdAt.$gte = startDate;
            if (endDate) filter.createdAt.$lte = endDate;
        }

        const [data, total] = await Promise.all([
            this.notificationModel
                .find(filter)
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .exec(),
            this.notificationModel.countDocuments(filter),
        ]);

        return { data, total, page, limit };
    }

    async findOne(id: string): Promise<Notification> {
        const notification = await this.notificationModel.findById(id).exec();

        if (!notification) {
            throw new NotFoundException(`Notification with ID ${id} not found`);
        }

        return notification;
    }

    async findByUserId(userId: string, limit: number = 50): Promise<Notification[]> {
        const cacheKey = `notifications-user-${userId}`;
        let notifications = await this.cacheManager.get<Notification[]>(cacheKey);

        if (!notifications) {
            notifications = await this.notificationModel
                .find({ userId })
                .sort({ createdAt: -1 })
                .limit(limit)
                .exec();

            await this.cacheManager.set(cacheKey, notifications, 300); // 5 minutes
        }

        return notifications;
    }

    async createBulkNotifications(bulkData: BulkNotification): Promise<Notification[]> {
        const notifications: CreateNotification[] = [];

        for (const userId of bulkData.userIds) {
            // Get user subscription to determine recipient details
            const subscription = await this.subscriptionModel.findOne({ userId });

            if (!subscription || !subscription.isActive) {
                continue; // Skip inactive users
            }

            // Check if user is subscribed to this channel
            if (!subscription.isChannelEnabled(bulkData.channel as any)) {
                continue; // Skip users not subscribed to this channel
            }

            const recipient: any = { userId };

            // Set recipient details based on channel
            switch (bulkData.channel) {
                case 'email':
                    if (subscription.email) {
                        recipient.email = subscription.email;
                    } else {
                        continue; // Skip if no email
                    }
                    break;
                case 'sms':
                    if (subscription.phoneNumber) {
                        recipient.phoneNumber = subscription.phoneNumber;
                    } else {
                        continue; // Skip if no phone number
                    }
                    break;
                case 'push':
                    if (subscription.pushToken) {
                        recipient.pushToken = subscription.pushToken;
                    } else {
                        continue; // Skip if no push token
                    }
                    break;
                case 'in_app':
                    // In-app notifications don't need additional recipient info
                    break;
            }

            notifications.push({
                templateId: bulkData.templateId,
                userId,
                channel: bulkData.channel,
                priority: bulkData.priority,
                subject: bulkData.subject,
                content: bulkData.content || '', // Will be populated from template if needed
                recipient,
                variables: bulkData.variables,
                scheduledAt: bulkData.scheduledAt,
                tags: bulkData.tags,
                metadata: bulkData.metadata,
                expiresAt: bulkData.expiresAt,
            });
        }

        // Create all notifications
        const createdNotifications = await this.notificationModel.insertMany(notifications);

        // Clear user caches
        for (const userId of bulkData.userIds) {
            await this.cacheManager.del(`notifications-user-${userId}`);
        }

        return createdNotifications as Notification[];
    }

    async markAsRead(id: string): Promise<Notification> {
        const notification = await this.findOne(id);

        if (notification.channel === 'in_app') {
            notification.status = NotificationStatus.DELIVERED;
            notification.deliveredAt = new Date();
            await notification.save();

            // Clear user cache
            await this.cacheManager.del(`notifications-user-${notification.userId}`);
        }

        return notification;
    }

    async markAllAsRead(userId: string): Promise<{ modifiedCount: number }> {
        const result = await this.notificationModel.updateMany(
            {
                userId,
                channel: 'in_app',
                status: { $in: [NotificationStatus.PENDING, NotificationStatus.SENT] }
            },
            {
                status: NotificationStatus.DELIVERED,
                deliveredAt: new Date(),
            }
        );

        // Clear user cache
        await this.cacheManager.del(`notifications-user-${userId}`);

        return { modifiedCount: result.modifiedCount };
    }

    async getNotificationStats(userId?: string): Promise<{
        totalNotifications: number;
        pendingNotifications: number;
        sentNotifications: number;
        deliveredNotifications: number;
        failedNotifications: number;
        notificationsByChannel: Record<string, number>;
        notificationsByPriority: Record<NotificationPriority, number>;
    }> {
        const filter = userId ? { userId } : {};

        const [
            totalNotifications,
            pendingNotifications,
            sentNotifications,
            deliveredNotifications,
            failedNotifications,
            channelStats,
            priorityStats,
        ] = await Promise.all([
            this.notificationModel.countDocuments(filter),
            this.notificationModel.countDocuments({ ...filter, status: NotificationStatus.PENDING }),
            this.notificationModel.countDocuments({ ...filter, status: NotificationStatus.SENT }),
            this.notificationModel.countDocuments({ ...filter, status: NotificationStatus.DELIVERED }),
            this.notificationModel.countDocuments({ ...filter, status: NotificationStatus.FAILED }),
            this.notificationModel.aggregate([
                { $match: filter },
                { $group: { _id: '$channel', count: { $sum: 1 } } },
            ]),
            this.notificationModel.aggregate([
                { $match: filter },
                { $group: { _id: '$priority', count: { $sum: 1 } } },
            ]),
        ]);

        const notificationsByChannel: Record<string, number> = {};
        const notificationsByPriority = {} as Record<NotificationPriority, number>;

        // Initialize with zeros
        ['email', 'sms', 'push', 'in_app'].forEach(channel => {
            notificationsByChannel[channel] = 0;
        });
        Object.values(NotificationPriority).forEach(priority => {
            notificationsByPriority[priority] = 0;
        });

        // Fill with actual counts
        channelStats.forEach(stat => {
            notificationsByChannel[stat._id] = stat.count;
        });
        priorityStats.forEach(stat => {
            notificationsByPriority[stat._id] = stat.count;
        });

        return {
            totalNotifications,
            pendingNotifications,
            sentNotifications,
            deliveredNotifications,
            failedNotifications,
            notificationsByChannel,
            notificationsByPriority,
        };
    }

    async getPendingNotifications(limit: number = 100): Promise<Notification[]> {
        return this.notificationModel
            .find({
                status: NotificationStatus.PENDING,
                $or: [
                    { scheduledAt: { $exists: false } },
                    { scheduledAt: { $lte: new Date() } }
                ]
            })
            .sort({ priority: -1, createdAt: 1 })
            .limit(limit)
            .exec();
    }

    async updateStatus(
        id: string,
        status: NotificationStatus,
        errorMessage?: string
    ): Promise<Notification> {
        const notification = await this.findOne(id);

        notification.status = status;

        switch (status) {
            case NotificationStatus.SENT:
                notification.sentAt = new Date();
                break;
            case NotificationStatus.DELIVERED:
                notification.deliveredAt = new Date();
                break;
            case NotificationStatus.FAILED:
                notification.failedAt = new Date();
                notification.retryCount += 1;
                if (errorMessage) {
                    notification.errorMessage = errorMessage;
                }
                break;
        }

        await notification.save();

        // Clear user cache
        await this.cacheManager.del(`notifications-user-${notification.userId}`);

        return notification;
    }

    async delete(id: string): Promise<{ message: string }> {
        const notification = await this.findOne(id);
        
        await this.notificationModel.findByIdAndDelete(id);

        // Clear user cache
        await this.cacheManager.del(`notifications-user-${notification.userId}`);

        return { message: 'Notification deleted successfully' };
    }
}