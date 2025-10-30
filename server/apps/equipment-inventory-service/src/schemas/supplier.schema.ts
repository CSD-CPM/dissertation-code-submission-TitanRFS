import { z } from 'zod';

export const SupplierCategory = z.enum(['equipment', 'supplies', 'services', 'seeds', 'chemicals', 'other']);
export const SupplierStatus = z.enum(['active', 'inactive']);

export const CreateSupplierSchema = z.object({
    name: z.string().min(1).max(200),
    contactPerson: z.string().max(100).optional(),
    email: z.string().email().max(100).optional(),
    phone: z.string().max(20).optional(),
    address: z.string().optional(),
    category: SupplierCategory,
    status: SupplierStatus.default('active'),
    paymentTerms: z.string().max(100).optional(),
    notes: z.string().optional(),
});

export const UpdateSupplierSchema = CreateSupplierSchema.partial();

export type CreateSupplierDto = z.infer<typeof CreateSupplierSchema>;
export type UpdateSupplierDto = z.infer<typeof UpdateSupplierSchema>;
