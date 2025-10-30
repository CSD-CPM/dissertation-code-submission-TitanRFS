import { z } from 'zod';

export const StockLevelSchema = z.object({
    id: z.string().uuid().optional(),
    itemId: z.string().uuid(),
    quantity: z.number().nonnegative(),
    reservedQuantity: z.number().nonnegative().default(0),
    batchNumber: z.string().max(100).optional(),
    expiryDate: z.date().optional(),
    location: z.string().max(200).optional(),
    unitCost: z.number().positive().optional(),
    totalValue: z.number().nonnegative().optional(),
    lastUpdated: z.date().optional(),
    createdAt: z.date().optional(),
    updatedAt: z.date().optional(),
});

export const CreateStockLevelSchema = StockLevelSchema.omit({
    id: true,
    totalValue: true,
    lastUpdated: true,
    createdAt: true,
    updatedAt: true,
});

export const UpdateStockLevelSchema = StockLevelSchema.partial().omit({
    id: true,
    itemId: true,
    totalValue: true,
    lastUpdated: true,
    createdAt: true,
    updatedAt: true,
});

export type StockLevel = z.infer<typeof StockLevelSchema>;
export type CreateStockLevel = z.infer<typeof CreateStockLevelSchema>;
export type UpdateStockLevel = z.infer<typeof UpdateStockLevelSchema>;