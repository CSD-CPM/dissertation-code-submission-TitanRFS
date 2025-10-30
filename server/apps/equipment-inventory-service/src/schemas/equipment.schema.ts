import { z } from 'zod';

export enum EquipmentStatus {
    ACTIVE = 'active',
    MAINTENANCE = 'maintenance',
    RETIRED = 'retired',
    OUT_OF_SERVICE = 'out_of_service',
}

export enum EquipmentType {
    TRACTOR = 'tractor',
    HARVESTER = 'harvester',
    PLANTER = 'planter',
    SPRAYER = 'sprayer',
    CULTIVATOR = 'cultivator',
    MOWER = 'mower',
    TRAILER = 'trailer',
    IMPLEMENT = 'implement',
    TOOL = 'tool',
    OTHER = 'other',
}

export const EquipmentSchema = z.object({
    id: z.string().uuid().optional(),
    name: z.string().min(1).max(200),
    type: z.nativeEnum(EquipmentType),
    model: z.string().min(1).max(100),
    manufacturer: z.string().min(1).max(100),
    serialNumber: z.string().min(1).max(100).optional(),
    year: z.number().int().min(1900).max(new Date().getFullYear() + 1).optional(),
    status: z.nativeEnum(EquipmentStatus).default(EquipmentStatus.ACTIVE),
    purchaseDate: z.date().optional(),
    purchasePrice: z.number().positive().optional(),
    currentValue: z.number().positive().optional(),
    location: z.string().max(200).optional(),
    description: z.string().optional(),
    specifications: z.record(z.string(), z.any()).default({}),
    operatingHours: z.number().nonnegative().default(0),
    fuelType: z.string().max(50).optional(),
    capacity: z.string().max(100).optional(),
    warrantyExpiry: z.date().optional(),
    insuranceExpiry: z.date().optional(),
    lastServiceDate: z.date().optional(),
    nextServiceDue: z.date().optional(),
    serviceIntervalHours: z.number().positive().optional(),
    notes: z.string().optional(),
    createdAt: z.date().optional(),
    updatedAt: z.date().optional(),
});

export const CreateEquipmentSchema = EquipmentSchema.omit({
    id: true,
    createdAt: true,
    updatedAt: true,
});

export const UpdateEquipmentSchema = EquipmentSchema.partial().omit({
    id: true,
    createdAt: true,
    updatedAt: true,
});

export type Equipment = z.infer<typeof EquipmentSchema>;
export type CreateEquipment = z.infer<typeof CreateEquipmentSchema>;
export type UpdateEquipment = z.infer<typeof UpdateEquipmentSchema>;