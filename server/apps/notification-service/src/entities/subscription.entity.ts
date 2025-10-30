import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export enum NotificationChannel {
    EMAIL = 'email',
    SMS = 'sms',
    PUSH = 'push',
    IN_APP = 'in_app',
}

export enum SubscriptionStatus {
    ACTIVE = 'active',
    PAUSED = 'paused',
    UNSUBSCRIBED = 'unsubscribed',
}

@Schema({ _id: false })
export class QuietHours {
    @Prop({ default: false })
    enabled: boolean;

    @Prop()
    startTime?: string; // HH:MM format

    @Prop()
    endTime?: string; // HH:MM format

    @Prop({ default: 'UTC' })
    timezone: string;
}

@Schema({ _id: false })
export class SubscriptionPreferences {
    @Prop({ required: true, enum: NotificationChannel })
    channel: NotificationChannel;

    @Prop({ default: true })
    enabled: boolean;

    @Prop({ enum: ['immediate', 'daily', 'weekly', 'monthly'], default: 'immediate' })
    frequency: string;

    @Prop({ type: QuietHours })
    quietHours?: QuietHours;
}

@Schema({ timestamps: true })
export class Subscription extends Document {
    @Prop({ required: true, index: true })
    userId: string;

    @Prop()
    email?: string;

    @Prop()
    phoneNumber?: string;

    @Prop()
    pushToken?: string;

    @Prop({ enum: SubscriptionStatus, default: SubscriptionStatus.ACTIVE })
    status: SubscriptionStatus;

    @Prop({ type: [SubscriptionPreferences], default: [] })
    preferences: SubscriptionPreferences[];

    @Prop({ type: [SubscriptionPreferences], default: [] })
    channels: SubscriptionPreferences[];

    @Prop({ type: [String], default: [] })
    categories: string[];

    @Prop({ type: [String], default: [] })
    tags: string[];

    @Prop({ type: Object, default: {} })
    metadata: Record<string, any>;

    @Prop()
    lastActivity?: Date;

    @Prop()
    createdAt: Date;

    @Prop()
    updatedAt: Date;

    // Helper methods
    getPreference(channel: NotificationChannel): SubscriptionPreferences | undefined {
        return this.preferences.find(p => p.channel === channel);
    }

    isChannelEnabled(channel: NotificationChannel): boolean {
        const preference = this.getPreference(channel);
        return preference ? preference.enabled : false;
    }

    get isActive(): boolean {
        return this.status === SubscriptionStatus.ACTIVE;
    }

    get hasEmailPreference(): boolean {
        return this.isChannelEnabled(NotificationChannel.EMAIL);
    }

    get hasSMSPreference(): boolean {
        return this.isChannelEnabled(NotificationChannel.SMS);
    }

    get hasPushPreference(): boolean {
        return this.isChannelEnabled(NotificationChannel.PUSH);
    }
}

export const SubscriptionSchema = SchemaFactory.createForClass(Subscription);

// Add indexes
SubscriptionSchema.index({ userId: 1 }, { unique: true });
SubscriptionSchema.index({ email: 1 });
SubscriptionSchema.index({ phoneNumber: 1 });
SubscriptionSchema.index({ status: 1 });
SubscriptionSchema.index({ categories: 1 });
SubscriptionSchema.index({ tags: 1 });
SubscriptionSchema.index({ lastActivity: 1 });

// Add methods to schema
SubscriptionSchema.methods.getPreference = function (channel: NotificationChannel) {
    return this.preferences.find((p: SubscriptionPreferences) => p.channel === channel);
};

SubscriptionSchema.methods.isChannelEnabled = function (channel: NotificationChannel) {
    const preference = this.getPreference(channel);
    return preference ? preference.enabled : false;
};

// Add virtual getters
SubscriptionSchema.virtual('isActive').get(function () {
    return this.status === SubscriptionStatus.ACTIVE;
});

SubscriptionSchema.virtual('hasEmailPreference').get(function () {
    return this.isChannelEnabled(NotificationChannel.EMAIL);
});

SubscriptionSchema.virtual('hasSMSPreference').get(function () {
    return this.isChannelEnabled(NotificationChannel.SMS);
});

SubscriptionSchema.virtual('hasPushPreference').get(function () {
    return this.isChannelEnabled(NotificationChannel.PUSH);
});