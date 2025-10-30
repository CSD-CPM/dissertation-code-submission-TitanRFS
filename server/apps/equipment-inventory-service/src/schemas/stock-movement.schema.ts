import { z } from 'zod';

export enum MovementType {
    IN = 'in',
    OUT = 'out',
    TRANSFER = 'transfer',
    ADJUSTMENT = 'adjustment',
    RETURN = 'return',
    WASTE = 'waste',
}

export enum MovementReason {
    PURCHASE = 'purchase',
    SALE = 'sale',
    USE = 'use',
    CONSUMPTION = 'consumption',
    TRANSFER = 'transfer',
    ADJUSTMENT = 'adjustment',
    RETURN = 'return',
    EXPIRED = 'expired',
    DAMAGED = 'damaged',
    LOST = 'lost',
    OTHER = 'other',
}

export const StockMovementSchema = z.object({
    id: z.string().uuid().optional(),
    itemId: z.string().uuid(),
    stockLevelId: z.string().uuid().optional(),
    type: z.nativeEnum(MovementType),
    reason: z.nativeEnum(MovementReason),
    quantity: z.number().positive(),
    unitCost: z.number().positive().optional(),
    totalCost: z.number().optional(),
    fromLocation: z.string().max(200).optional(),
    toLocation: z.string().max(200).optional(),
    batchNumber: z.string().max(100).optional(),
    referenceNumber: z.string().max(100).optional(),
    referenceType: z.string().max(50).optional(), // e.g., 'task', 'order', 'transfer'
    referenceId: z.string().uuid().optional(),
    performedBy: z.string().uuid(),
    notes: z.string().optional(),
    movementDate: z.date().default(() => new Date()),
    createdAt: z.date().optional(),
});

export const CreateStockMovementSchema = StockMovementSchema.omit({
    id: true,
    totalCost: true,
    createdAt: true,
});

export const UpdateStockMovementSchema = StockMovementSchema.partial().omit({
    id: true,
    itemId: true,
    performedBy: true,
    createdAt: true,
});

export type StockMovement = z.infer<typeof StockMovementSchema>;
export type CreateStockMovement = z.infer<typeof CreateStockMovementSchema>;
export type UpdateStockMovement = z.infer<typeof UpdateStockMovementSchema>;