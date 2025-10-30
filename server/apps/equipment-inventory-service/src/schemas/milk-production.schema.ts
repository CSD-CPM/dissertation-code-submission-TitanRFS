import { z } from 'zod';

export const MilkProductionSchema = z.object({
    id: z.string().uuid().optional(),
    livestockId: z.string().uuid(),
    date: z.coerce.date(),
    quantityLiters: z.number().nonnegative(),
    session: z.enum(['morning', 'noon', 'evening', 'other']).optional(),
    fatPercentage: z.number().min(0).max(100).optional(),
    proteinPercentage: z.number().min(0).max(100).optional(),
    notes: z.string().optional(),
    createdAt: z.date().optional(),
    updatedAt: z.date().optional(),
});

export const CreateMilkProductionSchema = MilkProductionSchema.omit({
    id: true,
    createdAt: true,
    updatedAt: true,
});

export const UpdateMilkProductionSchema = MilkProductionSchema.partial().omit({
    id: true,
    createdAt: true,
    updatedAt: true,
    livestockId: true,
});

export type MilkProduction = z.infer<typeof MilkProductionSchema>;
export type CreateMilkProduction = z.infer<typeof CreateMilkProductionSchema>;
export type UpdateMilkProduction = z.infer<typeof UpdateMilkProductionSchema>;


