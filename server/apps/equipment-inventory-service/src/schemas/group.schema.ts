import { z } from 'zod';

export const LivestockGroupSchema = z.object({
    id: z.string().uuid().optional(),
    name: z.string().min(1).max(150),
    description: z.string().optional(),
    createdAt: z.date().optional(),
    updatedAt: z.date().optional(),
});

export const CreateLivestockGroupSchema = LivestockGroupSchema.omit({ id: true, createdAt: true, updatedAt: true });
export const UpdateLivestockGroupSchema = LivestockGroupSchema.partial().omit({ id: true, createdAt: true, updatedAt: true });

export const GroupMemberUpdateSchema = z.object({
    addIds: z.array(z.string().uuid()).default([]),
    removeIds: z.array(z.string().uuid()).default([]),
});

export const GroupMilkSchema = z.object({
    id: z.string().uuid().optional(),
    groupId: z.string().uuid(),
    date: z.coerce.date(),
    totalLiters: z.number().nonnegative(),
    notes: z.string().optional(),
});

export const CreateGroupMilkSchema = GroupMilkSchema.omit({ id: true });
export const UpdateGroupMilkSchema = GroupMilkSchema.partial().omit({ id: true, groupId: true });

export type CreateLivestockGroup = z.infer<typeof CreateLivestockGroupSchema>;
export type UpdateLivestockGroup = z.infer<typeof UpdateLivestockGroupSchema>;
export type GroupMemberUpdate = z.infer<typeof GroupMemberUpdateSchema>;
export type CreateGroupMilk = z.infer<typeof CreateGroupMilkSchema>;
export type UpdateGroupMilk = z.infer<typeof UpdateGroupMilkSchema>;


