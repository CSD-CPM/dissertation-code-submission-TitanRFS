import { z } from 'zod';

export enum MaintenanceType {
    PREVENTIVE = 'preventive',
    CORRECTIVE = 'corrective',
    EMERGENCY = 'emergency',
    INSPECTION = 'inspection',
    CALIBRATION = 'calibration',
}

export enum MaintenanceStatus {
    SCHEDULED = 'scheduled',
    IN_PROGRESS = 'in_progress',
    COMPLETED = 'completed',
    CANCELLED = 'cancelled',
}

export const MaintenanceRecordSchema = z.object({
    id: z.string().uuid().optional(),
    equipmentId: z.string().uuid(),
    type: z.nativeEnum(MaintenanceType),
    status: z.nativeEnum(MaintenanceStatus).default(MaintenanceStatus.SCHEDULED),
    title: z.string().min(1).max(200),
    description: z.string().optional(),
    scheduledDate: z.date(),
    completedDate: z.date().optional(),
    operatingHoursAtService: z.number().nonnegative().optional(),
    cost: z.number().positive().optional(),
    performedBy: z.string().max(200).optional(),
    serviceProvider: z.string().max(200).optional(),
    partsUsed: z.array(z.string()).default([]),
    workPerformed: z.string().optional(),
    notes: z.string().optional(),
    nextServiceDue: z.date().optional(),
    createdAt: z.date().optional(),
    updatedAt: z.date().optional(),
});

export const CreateMaintenanceRecordSchema = MaintenanceRecordSchema.omit({
    id: true,
    status: true,
    completedDate: true,
    createdAt: true,
    updatedAt: true,
});

export const UpdateMaintenanceRecordSchema = MaintenanceRecordSchema.partial().omit({
    id: true,
    equipmentId: true,
    createdAt: true,
    updatedAt: true,
});

export type MaintenanceRecord = z.infer<typeof MaintenanceRecordSchema>;
export type CreateMaintenanceRecord = z.infer<typeof CreateMaintenanceRecordSchema>;
export type UpdateMaintenanceRecord = z.infer<typeof UpdateMaintenanceRecordSchema>;