import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export enum NotificationStatus {
    PENDING = 'pending',
    SENT = 'sent',
    DELIVERED = 'delivered',
    PARTIALLY_DELIVERED = 'partially_delivered',
    FAILED = 'failed',
    CANCELLED = 'cancelled',
}

export enum NotificationPriority {
    LOW = 'low',
    NORMAL = 'normal',
    MEDIUM = 'medium',
    HIGH = 'high',
    URGENT = 'urgent',
}

@Schema({ _id: false })
export class NotificationRecipient {
    @Prop()
    email?: string;

    @Prop()
    phoneNumber?: string;

    @Prop()
    pushToken?: string;

    @Prop()
    userId?: string;
}

@Schema({ timestamps: true })
export class Notification extends Document {
    @Prop({ index: true })
    templateId?: string;

    @Prop({ required: true, index: true })
    userId: string;

    @Prop({ required: true, enum: ['email', 'sms', 'push', 'in_app'] })
    channel: string;

    @Prop({ type: [String], default: [] })
    channels: string[];

    @Prop({ enum: NotificationPriority, default: NotificationPriority.NORMAL })
    priority: NotificationPriority;

    @Prop({ enum: NotificationStatus, default: NotificationStatus.PENDING, index: true })
    status: NotificationStatus;

    @Prop({ maxlength: 500 })
    subject?: string;

    @Prop({ required: true })
    content: string;

    @Prop({ type: NotificationRecipient, required: true })
    recipient: NotificationRecipient;

    @Prop({ type: Object, default: {} })
    variables: Record<string, any>;

    @Prop({ index: true })
    scheduledAt?: Date;

    @Prop()
    sentAt?: Date;

    @Prop()
    deliveredAt?: Date;

    @Prop()
    failedAt?: Date;

    @Prop()
    errorMessage?: string;

    @Prop({ default: 0 })
    retryCount: number;

    @Prop({ default: 3 })
    maxRetries: number;

    @Prop({ type: [String], default: [], index: true })
    tags: string[];

    @Prop({ type: Object, default: {} })
    metadata: Record<string, any>;

    @Prop({ type: Array, default: [] })
    deliveryResults: Array<{
        channel: string;
        success: boolean;
        messageId?: string;
        error?: string;
        deliveredAt?: Date;
    }>;

    @Prop({ index: true })
    scheduledFor?: Date;

    @Prop({ index: true })
    expiresAt?: Date;

    @Prop()
    createdAt: Date;

    @Prop()
    updatedAt: Date;

    // Helper methods
    get isPending(): boolean {
        return this.status === NotificationStatus.PENDING;
    }

    get isSent(): boolean {
        return this.status === NotificationStatus.SENT;
    }

    get isDelivered(): boolean {
        return this.status === NotificationStatus.DELIVERED;
    }

    get isFailed(): boolean {
        return this.status === NotificationStatus.FAILED;
    }

    get isCancelled(): boolean {
        return this.status === NotificationStatus.CANCELLED;
    }

    get canRetry(): boolean {
        return this.isFailed && this.retryCount < this.maxRetries;
    }

    get isExpired(): boolean {
        return this.expiresAt ? new Date() > this.expiresAt : false;
    }

    get isScheduled(): boolean {
        return this.scheduledAt ? new Date() < this.scheduledAt : false;
    }

    get isEmail(): boolean {
        return this.channel === 'email';
    }

    get isSMS(): boolean {
        return this.channel === 'sms';
    }

    get isPush(): boolean {
        return this.channel === 'push';
    }

    get isInApp(): boolean {
        return this.channel === 'in_app';
    }
}

export const NotificationSchema = SchemaFactory.createForClass(Notification);

// Add indexes
NotificationSchema.index({ userId: 1, status: 1 });
NotificationSchema.index({ channel: 1, status: 1 });
NotificationSchema.index({ priority: 1, status: 1 });
NotificationSchema.index({ scheduledAt: 1, status: 1 });
NotificationSchema.index({ createdAt: 1 });
NotificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // TTL index

// Add virtual getters
NotificationSchema.virtual('isPending').get(function () {
    return this.status === NotificationStatus.PENDING;
});

NotificationSchema.virtual('isSent').get(function () {
    return this.status === NotificationStatus.SENT;
});

NotificationSchema.virtual('isDelivered').get(function () {
    return this.status === NotificationStatus.DELIVERED;
});

NotificationSchema.virtual('isFailed').get(function () {
    return this.status === NotificationStatus.FAILED;
});

NotificationSchema.virtual('isCancelled').get(function () {
    return this.status === NotificationStatus.CANCELLED;
});

NotificationSchema.virtual('canRetry').get(function () {
    return this.isFailed && this.retryCount < this.maxRetries;
});

NotificationSchema.virtual('isExpired').get(function () {
    return this.expiresAt ? new Date() > this.expiresAt : false;
});

NotificationSchema.virtual('isScheduled').get(function () {
    return this.scheduledAt ? new Date() < this.scheduledAt : false;
});

NotificationSchema.virtual('isEmail').get(function () {
    return this.channel === 'email';
});

NotificationSchema.virtual('isSMS').get(function () {
    return this.channel === 'sms';
});

NotificationSchema.virtual('isPush').get(function () {
    return this.channel === 'push';
});

NotificationSchema.virtual('isInApp').get(function () {
    return this.channel === 'in_app';
});