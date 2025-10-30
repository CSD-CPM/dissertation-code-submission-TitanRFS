import { z } from 'zod';

export const FeedRationSchema = z.object({
    id: z.string().uuid().optional(),
    name: z.string().min(1).max(150),
    description: z.string().optional(),
    dryMatterPercent: z.number().min(0).max(100).optional(),
    ingredients: z.array(z.object({
        itemId: z.string().uuid().optional(),
        name: z.string().min(1),
        percentage: z.number().min(0).max(100),
    })).default([]),
    targetKgPerHeadPerDay: z.number().nonnegative().optional(),
    createdAt: z.date().optional(),
    updatedAt: z.date().optional(),
});

export const CreateFeedRationSchema = FeedRationSchema.omit({ id: true, createdAt: true, updatedAt: true });
export const UpdateFeedRationSchema = FeedRationSchema.partial().omit({ id: true, createdAt: true, updatedAt: true });

export type FeedRation = z.infer<typeof FeedRationSchema>;
export type CreateFeedRation = z.infer<typeof CreateFeedRationSchema>;
export type UpdateFeedRation = z.infer<typeof UpdateFeedRationSchema>;

export const FeedingEventSchema = z.object({
    id: z.string().uuid().optional(),
    livestockId: z.string().uuid(),
    rationId: z.string().uuid().optional(),
    dateTime: z.coerce.date(),
    quantityKg: z.number().nonnegative(),
    notes: z.string().optional(),
    createdAt: z.date().optional(),
    updatedAt: z.date().optional(),
});

export const CreateFeedingEventSchema = FeedingEventSchema.omit({ id: true, createdAt: true, updatedAt: true });
export const UpdateFeedingEventSchema = FeedingEventSchema.partial().omit({ id: true, createdAt: true, updatedAt: true, livestockId: true });

export type FeedingEvent = z.infer<typeof FeedingEventSchema>;
export type CreateFeedingEvent = z.infer<typeof CreateFeedingEventSchema>;
export type UpdateFeedingEvent = z.infer<typeof UpdateFeedingEventSchema>;


