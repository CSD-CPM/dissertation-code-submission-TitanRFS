import { z } from 'zod';
import { LivestockSpecies, LivestockSex, LivestockStatus, LivestockAgeCategory } from '../entities/livestock.entity';

export const LivestockSchema = z.object({
    id: z.string().uuid().optional(),
    tagId: z.string().min(1).max(100),
    name: z.string().max(200).optional(),
    species: z.nativeEnum(LivestockSpecies),
    breed: z.string().max(100).optional(),
    sex: z.nativeEnum(LivestockSex),
    birthDate: z.coerce.date().optional(),
    purchaseDate: z.coerce.date().optional(),
    status: z.nativeEnum(LivestockStatus).default(LivestockStatus.ACTIVE),
    location: z.string().max(200).optional(),
    weightKg: z.number().positive().optional(),
    ageCategory: z.nativeEnum(LivestockAgeCategory).optional(),
    motherId: z.string().uuid().optional(),
    fatherId: z.string().uuid().optional(),
    supplierId: z.string().uuid().optional(),
    notes: z.string().optional(),
    culledAt: z.coerce.date().optional(),
    culledReason: z.string().optional(),
    createdAt: z.date().optional(),
    updatedAt: z.date().optional(),
});

export const CreateLivestockSchema = LivestockSchema.omit({
    id: true,
    createdAt: true,
    updatedAt: true,
});

export const UpdateLivestockSchema = LivestockSchema.partial().omit({
    id: true,
    createdAt: true,
    updatedAt: true,
});

export type Livestock = z.infer<typeof LivestockSchema>;
export type CreateLivestock = z.infer<typeof CreateLivestockSchema>;
export type UpdateLivestock = z.infer<typeof UpdateLivestockSchema>;

export const BulkCreateLivestockSchema = z.object({
    count: z.number().int().min(1).max(1000),
    tagPrefix: z.string().min(1).max(50),
    startNumber: z.number().int().min(1).default(1),
    zeroPad: z.number().int().min(0).max(10).default(3),
    defaults: CreateLivestockSchema.extend({
        tagId: z.string().optional(),
    }),
})

export type BulkCreateLivestock = z.infer<typeof BulkCreateLivestockSchema>;


