import { z } from 'zod';
import { ItemCategory, ItemUnit } from '../entities/inventory-item.entity';

export const InventoryItemSchema = z.object({
    id: z.string().uuid().optional(),
    name: z.string().min(1).max(200),
    description: z.string().optional(),
    category: z.nativeEnum(ItemCategory),
    sku: z.string().min(1).max(100).optional(),
    barcode: z.string().max(100).optional(),
    unit: z.nativeEnum(ItemUnit),
    unitCost: z.number().positive().optional(),
    reorderLevel: z.number().nonnegative().default(0),
    maxStockLevel: z.number().positive().optional(),
    location: z.string().max(200).optional(),
    supplierId: z.string().uuid().optional(),
    expiryTracking: z.boolean().default(false),
    batchTracking: z.boolean().default(false),
    isActive: z.boolean().default(true),
    notes: z.string().optional(),
    createdAt: z.date().optional(),
    updatedAt: z.date().optional(),
});

export const CreateInventoryItemSchema = InventoryItemSchema.omit({
    id: true,
    createdAt: true,
    updatedAt: true,
}).extend({
    // Frontend compatibility - accept these alternative field names
    currentStock: z.number().nonnegative().optional(),
    minimumStock: z.number().nonnegative().optional(),
    maximumStock: z.number().positive().optional(),
});

export const UpdateInventoryItemSchema = InventoryItemSchema.partial().omit({
    id: true,
    createdAt: true,
    updatedAt: true,
});

export type InventoryItem = z.infer<typeof InventoryItemSchema>;
export type CreateInventoryItem = z.infer<typeof CreateInventoryItemSchema>;
export type UpdateInventoryItem = z.infer<typeof UpdateInventoryItemSchema>;