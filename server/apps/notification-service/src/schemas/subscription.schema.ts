import { z } from 'zod';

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

export const SubscriptionPreferencesSchema = z.object({
    channel: z.nativeEnum(NotificationChannel),
    enabled: z.boolean().default(true),
    frequency: z.enum(['immediate', 'daily', 'weekly', 'monthly']).default('immediate'),
    quietHours: z.object({
        enabled: z.boolean().default(false),
        startTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).optional(), // HH:MM format
        endTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).optional(), // HH:MM format
        timezone: z.string().default('UTC'),
    }).optional(),
});

export const SubscriptionSchema = z.object({
    id: z.string().optional(),
    userId: z.string(),
    email: z.string().email().optional(),
    phoneNumber: z.string().optional(),
    pushToken: z.string().optional(),
    status: z.nativeEnum(SubscriptionStatus).default(SubscriptionStatus.ACTIVE),
    preferences: z.array(SubscriptionPreferencesSchema).default([]),
    categories: z.array(z.string()).default([]), // Categories user is subscribed to
    tags: z.array(z.string()).default([]),
    metadata: z.record(z.string(), z.any()).default({}),
    lastActivity: z.date().optional(),
    createdAt: z.date().optional(),
    updatedAt: z.date().optional(),
});

export const CreateSubscriptionSchema = SubscriptionSchema.omit({
    id: true,
    lastActivity: true,
    createdAt: true,
    updatedAt: true,
});

export const UpdateSubscriptionSchema = SubscriptionSchema.partial().omit({
    id: true,
    userId: true,
    createdAt: true,
    updatedAt: true,
});

export type Subscription = z.infer<typeof SubscriptionSchema>;
export type CreateSubscription = z.infer<typeof CreateSubscriptionSchema>;
export type UpdateSubscription = z.infer<typeof UpdateSubscriptionSchema>;
export type SubscriptionPreferences = z.infer<typeof SubscriptionPreferencesSchema>;