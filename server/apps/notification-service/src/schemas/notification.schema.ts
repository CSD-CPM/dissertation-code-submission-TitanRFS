import { z } from 'zod';

export enum NotificationStatus {
    PENDING = 'pending',
    SENT = 'sent',
    DELIVERED = 'delivered',
    FAILED = 'failed',
    CANCELLED = 'cancelled',
}

export enum NotificationPriority {
    LOW = 'low',
    NORMAL = 'normal',
    HIGH = 'high',
    URGENT = 'urgent',
}

export const NotificationSchema = z.object({
    id: z.string().optional(),
    templateId: z.string().optional(),
    userId: z.string(),
    channel: z.enum(['email', 'sms', 'push', 'in_app']),
    priority: z.nativeEnum(NotificationPriority).default(NotificationPriority.NORMAL),
    status: z.nativeEnum(NotificationStatus).default(NotificationStatus.PENDING),
    subject: z.string().max(500).optional(),
    content: z.string().min(1),
    recipient: z.object({
        email: z.string().email().optional(),
        phoneNumber: z.string().optional(),
        pushToken: z.string().optional(),
        userId: z.string().optional(),
    }),
    variables: z.record(z.string(), z.any()).default({}),
    scheduledAt: z.date().optional(),
    sentAt: z.date().optional(),
    deliveredAt: z.date().optional(),
    failedAt: z.date().optional(),
    errorMessage: z.string().optional(),
    retryCount: z.number().int().nonnegative().default(0),
    maxRetries: z.number().int().nonnegative().default(3),
    tags: z.array(z.string()).default([]),
    metadata: z.record(z.string(), z.any()).default({}),
    expiresAt: z.date().optional(),
    createdAt: z.date().optional(),
    updatedAt: z.date().optional(),
});

export const CreateNotificationSchema = NotificationSchema.omit({
    id: true,
    status: true,
    sentAt: true,
    deliveredAt: true,
    failedAt: true,
    errorMessage: true,
    retryCount: true,
    createdAt: true,
    updatedAt: true,
});

export const UpdateNotificationSchema = NotificationSchema.partial().omit({
    id: true,
    userId: true,
    createdAt: true,
    updatedAt: true,
});

export const BulkNotificationSchema = z.object({
    templateId: z.string().optional(),
    userIds: z.array(z.string()).min(1),
    channel: z.enum(['email', 'sms', 'push', 'in_app']),
    priority: z.nativeEnum(NotificationPriority).default(NotificationPriority.NORMAL),
    subject: z.string().max(500).optional(),
    content: z.string().min(1).optional(),
    variables: z.record(z.string(), z.any()).default({}),
    scheduledAt: z.date().optional(),
    tags: z.array(z.string()).default([]),
    metadata: z.record(z.string(), z.any()).default({}),
    expiresAt: z.date().optional(),
});

export type Notification = z.infer<typeof NotificationSchema>;
export type CreateNotification = z.infer<typeof CreateNotificationSchema>;
export type UpdateNotification = z.infer<typeof UpdateNotificationSchema>;
export type BulkNotification = z.infer<typeof BulkNotificationSchema>;