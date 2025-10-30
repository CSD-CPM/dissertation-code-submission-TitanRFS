import { z } from 'zod';

export const FeedingScheduleSchema = z.object({
    id: z.string().uuid().optional(),
    name: z.string().min(1).max(150),
    description: z.string().optional(),
    feedTimes: z.array(z.string()).default([]),
    rationId: z.string().uuid().optional(),
    targetKgPerFeeding: z.number().nonnegative().optional(),
    daysOfWeek: z.array(z.string()).default(['Mon','Tue','Wed','Thu','Fri','Sat','Sun']),
    groupId: z.string().uuid().optional(),
    createdAt: z.date().optional(),
    updatedAt: z.date().optional(),
});

export const CreateFeedingScheduleSchema = FeedingScheduleSchema.omit({ id: true, createdAt: true, updatedAt: true });
export const UpdateFeedingScheduleSchema = FeedingScheduleSchema.partial().omit({ id: true, createdAt: true, updatedAt: true });

export type FeedingSchedule = z.infer<typeof FeedingScheduleSchema>;
export type CreateFeedingSchedule = z.infer<typeof CreateFeedingScheduleSchema>;
export type UpdateFeedingSchedule = z.infer<typeof UpdateFeedingScheduleSchema>;


