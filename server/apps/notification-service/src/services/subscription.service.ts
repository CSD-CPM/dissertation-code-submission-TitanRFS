import { Injectable, NotFoundException, ConflictException, Inject } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import {
    Subscription,
    SubscriptionStatus,
    NotificationChannel,
    SubscriptionPreferences
} from '../entities/subscription.entity';
import { CreateSubscription, UpdateSubscription } from '../schemas/subscription.schema';

@Injectable()
export class SubscriptionService {
    constructor(
        @InjectModel(Subscription.name) private subscriptionModel: Model<Subscription>,
        @Inject(CACHE_MANAGER) private cacheManager: Cache,
    ) { }

    async create(createSubscriptionData: CreateSubscription): Promise<Subscription> {
        // Check if subscription already exists for this user
        const existingSubscription = await this.subscriptionModel.findOne({
            userId: createSubscriptionData.userId,
        });

        if (existingSubscription) {
            throw new ConflictException('Subscription already exists for this user');
        }

        const subscription = new this.subscriptionModel(createSubscriptionData);
        const savedSubscription = await subscription.save();

        // Clear cache
        await this.cacheManager.del(`subscription-user-${savedSubscription.userId}`);

        return savedSubscription;
    }

    async findAll(
        page: number = 1,
        limit: number = 10,
        status?: SubscriptionStatus,
        channel?: NotificationChannel,
        categories?: string[],
    ): Promise<{ data: Subscription[]; total: number; page: number; limit: number }> {
        const filter: any = {};

        if (status) {
            filter.status = status;
        }

        if (channel) {
            filter['preferences.channel'] = channel;
            filter['preferences.enabled'] = true;
        }

        if (categories && categories.length > 0) {
            filter.categories = { $in: categories };
        }

        const [data, total] = await Promise.all([
            this.subscriptionModel
                .find(filter)
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .exec(),
            this.subscriptionModel.countDocuments(filter),
        ]);

        return { data, total, page, limit };
    }

    async findOne(id: string): Promise<Subscription> {
        const subscription = await this.subscriptionModel.findById(id).exec();

        if (!subscription) {
            throw new NotFoundException(`Subscription with ID ${id} not found`);
        }

        return subscription;
    }

    async findByUserId(userId: string): Promise<Subscription> {
        const cacheKey = `subscription-user-${userId}`;
        let subscription = await this.cacheManager.get<Subscription>(cacheKey);

        if (!subscription) {
            subscription = await this.subscriptionModel.findOne({ userId }).exec();

            if (!subscription) {
                throw new NotFoundException(`Subscription for user ${userId} not found`);
            }

            await this.cacheManager.set(cacheKey, subscription, 300); // 5 minutes
        }

        return subscription;
    }

    async getSubscription(userId: string): Promise<Subscription | null> {
        try {
            return await this.findByUserId(userId);
        } catch (error) {
            if (error instanceof NotFoundException) {
                return null;
            }
            throw error;
        }
    }

    async update(id: string, updateSubscriptionData: UpdateSubscription): Promise<Subscription> {
        const subscription = await this.findOne(id);

        const updatedSubscription = await this.subscriptionModel
            .findByIdAndUpdate(id, updateSubscriptionData, { new: true })
            .exec();

        // Clear cache
        await this.cacheManager.del(`subscription-user-${subscription.userId}`);

        return updatedSubscription;
    }

    async updateByUserId(userId: string, updateSubscriptionData: UpdateSubscription): Promise<Subscription> {
        const subscription = await this.findByUserId(userId);
        return this.update(subscription.id, updateSubscriptionData);
    }

    async remove(id: string): Promise<void> {
        const subscription = await this.findOne(id);
        await this.subscriptionModel.findByIdAndDelete(id).exec();

        // Clear cache
        await this.cacheManager.del(`subscription-user-${subscription.userId}`);
    }

    async updatePreferences(
        userId: string,
        preferences: SubscriptionPreferences[],
    ): Promise<Subscription> {
        const subscription = await this.findByUserId(userId);

        subscription.preferences = preferences;
        subscription.lastActivity = new Date();

        const updatedSubscription = await subscription.save();

        // Clear cache
        await this.cacheManager.del(`subscription-user-${userId}`);

        return updatedSubscription;
    }

    async subscribe(
        userId: string,
        channel: NotificationChannel,
        categories?: string[],
    ): Promise<Subscription> {
        try {
            const subscription = await this.findByUserId(userId);

            // Update existing preference or add new one
            const existingPreferenceIndex = subscription.preferences.findIndex(
                p => p.channel === channel
            );

            if (existingPreferenceIndex >= 0) {
                subscription.preferences[existingPreferenceIndex].enabled = true;
            } else {
                subscription.preferences.push({
                    channel,
                    enabled: true,
                    frequency: 'immediate',
                });
            }

            // Add categories if provided
            if (categories) {
                categories.forEach(category => {
                    if (!subscription.categories.includes(category)) {
                        subscription.categories.push(category);
                    }
                });
            }

            subscription.lastActivity = new Date();
            const updatedSubscription = await subscription.save();

            // Clear cache
            await this.cacheManager.del(`subscription-user-${userId}`);

            return updatedSubscription;
        } catch (error) {
            if (error instanceof NotFoundException) {
                // Create new subscription
                return this.create({
                    userId,
                    preferences: [{
                        channel,
                        enabled: true,
                        frequency: 'immediate',
                    }],
                    categories: categories || [],
                    status: SubscriptionStatus.ACTIVE,
                });
            }
            throw error;
        }
    }

    async unsubscribe(
        userId: string,
        channel?: NotificationChannel,
        categories?: string[],
    ): Promise<Subscription> {
        const subscription = await this.findByUserId(userId);

        if (channel) {
            // Disable specific channel
            const preferenceIndex = subscription.preferences.findIndex(
                p => p.channel === channel
            );

            if (preferenceIndex >= 0) {
                subscription.preferences[preferenceIndex].enabled = false;
            }
        } else {
            // Disable all channels
            subscription.preferences.forEach(preference => {
                preference.enabled = false;
            });
            subscription.status = SubscriptionStatus.UNSUBSCRIBED;
        }

        // Remove categories if provided
        if (categories) {
            subscription.categories = subscription.categories.filter(
                category => !categories.includes(category)
            );
        }

        subscription.lastActivity = new Date();
        const updatedSubscription = await subscription.save();

        // Clear cache
        await this.cacheManager.del(`subscription-user-${userId}`);

        return updatedSubscription;
    }

    async findSubscribersForChannel(
        channel: NotificationChannel,
        categories?: string[],
    ): Promise<Subscription[]> {
        const filter: any = {
            status: SubscriptionStatus.ACTIVE,
            'preferences.channel': channel,
            'preferences.enabled': true,
        };

        if (categories && categories.length > 0) {
            filter.categories = { $in: categories };
        }

        return this.subscriptionModel.find(filter).exec();
    }

    async getSubscriptionStats(): Promise<{
        totalSubscriptions: number;
        activeSubscriptions: number;
        subscriptionsByStatus: Record<SubscriptionStatus, number>;
        subscriptionsByChannel: Record<NotificationChannel, number>;
        topCategories: Array<{ category: string; count: number }>;
    }> {
        const [
            totalSubscriptions,
            activeSubscriptions,
            statusStats,
            channelStats,
            categoryStats,
        ] = await Promise.all([
            this.subscriptionModel.countDocuments(),
            this.subscriptionModel.countDocuments({ status: SubscriptionStatus.ACTIVE }),
            this.subscriptionModel.aggregate([
                { $group: { _id: '$status', count: { $sum: 1 } } },
            ]),
            this.subscriptionModel.aggregate([
                { $unwind: '$preferences' },
                { $match: { 'preferences.enabled': true } },
                { $group: { _id: '$preferences.channel', count: { $sum: 1 } } },
            ]),
            this.subscriptionModel.aggregate([
                { $unwind: '$categories' },
                { $group: { _id: '$categories', count: { $sum: 1 } } },
                { $sort: { count: -1 } },
                { $limit: 10 },
            ]),
        ]);

        const subscriptionsByStatus = {} as Record<SubscriptionStatus, number>;
        const subscriptionsByChannel = {} as Record<NotificationChannel, number>;

        // Initialize with zeros
        Object.values(SubscriptionStatus).forEach(status => {
            subscriptionsByStatus[status] = 0;
        });
        Object.values(NotificationChannel).forEach(channel => {
            subscriptionsByChannel[channel] = 0;
        });

        // Fill with actual counts
        statusStats.forEach(stat => {
            subscriptionsByStatus[stat._id] = stat.count;
        });
        channelStats.forEach(stat => {
            subscriptionsByChannel[stat._id] = stat.count;
        });

        const topCategories = categoryStats.map(stat => ({
            category: stat._id,
            count: stat.count,
        }));

        return {
            totalSubscriptions,
            activeSubscriptions,
            subscriptionsByStatus,
            subscriptionsByChannel,
            topCategories,
        };
    }
}