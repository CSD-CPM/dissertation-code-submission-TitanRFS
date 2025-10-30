import { z } from 'zod';
import { TenantEntitySchema } from './common.schemas';

// Account schemas
export const AccountTypeSchema = z.enum(['CASH', 'BANK', 'EXPENSE', 'REVENUE', 'ASSET', 'LIABILITY', 'EQUITY']);

export const AccountSchema = TenantEntitySchema.extend({
    name: z.string().min(1).max(100),
    type: AccountTypeSchema,
    description: z.string().max(500).optional(),
    balance: z.number(),
    currency: z.string().length(3).optional(), // ISO 4217 currency codes
    isActive: z.boolean().default(true),
    metadata: z.record(z.any()).optional(),
});

// Category schemas
export const CategoryTypeSchema = z.enum(['INCOME', 'EXPENSE']);

export const CategorySchema = TenantEntitySchema.extend({
    name: z.string().min(1).max(100),
    type: CategoryTypeSchema,
    description: z.string().max(500).optional(),
    parentCategoryId: z.string().uuid().optional(),
    isActive: z.boolean().default(true),
    metadata: z.record(z.any()).optional(),
});

// Transaction schemas
export const TransactionTypeSchema = z.enum(['INCOME', 'EXPENSE', 'TRANSFER']);
export const TransactionStatusSchema = z.enum(['PENDING', 'COMPLETED', 'CANCELLED']);

export const TransactionSchema = TenantEntitySchema.extend({
    accountId: z.string().uuid(),
    type: TransactionTypeSchema,
    amount: z.number().positive(),
    description: z.string().min(1).max(500),
    categoryId: z.string().uuid().optional(),
    date: z.date(),
    status: TransactionStatusSchema.default('COMPLETED'),
    referenceType: z.string().max(50).optional(),
    referenceId: z.string().uuid().optional(),
    receipt: z.string().max(100).optional(),
    metadata: z.record(z.any()).optional(),
});

// Request DTOs
export const CreateAccountRequestSchema = z.object({
    name: z.string().min(1).max(100),
    type: AccountTypeSchema,
    description: z.string().max(500).optional(),
    currency: z.string().length(3).optional(),
    metadata: z.record(z.any()).optional(),
});

export const UpdateAccountRequestSchema = z.object({
    name: z.string().min(1).max(100).optional(),
    description: z.string().max(500).optional(),
    isActive: z.boolean().optional(),
    metadata: z.record(z.any()).optional(),
});

export const CreateCategoryRequestSchema = z.object({
    name: z.string().min(1).max(100),
    type: CategoryTypeSchema,
    description: z.string().max(500).optional(),
    parentCategoryId: z.string().uuid().optional(),
    metadata: z.record(z.any()).optional(),
});

export const UpdateCategoryRequestSchema = z.object({
    name: z.string().min(1).max(100).optional(),
    description: z.string().max(500).optional(),
    parentCategoryId: z.string().uuid().optional(),
    isActive: z.boolean().optional(),
    metadata: z.record(z.any()).optional(),
});

export const CreateTransactionRequestSchema = z.object({
    accountId: z.string().uuid(),
    type: TransactionTypeSchema,
    amount: z.number().positive(),
    description: z.string().min(1).max(500),
    categoryId: z.string().uuid().optional(),
    date: z.coerce.date(),
    referenceType: z.string().max(50).optional(),
    referenceId: z.string().uuid().optional(),
    receipt: z.string().max(100).optional(),
    metadata: z.record(z.any()).optional(),
});

export const UpdateTransactionRequestSchema = z.object({
    type: TransactionTypeSchema.optional(),
    amount: z.number().positive().optional(),
    description: z.string().min(1).max(500).optional(),
    categoryId: z.string().uuid().optional(),
    date: z.coerce.date().optional(),
    status: TransactionStatusSchema.optional(),
    referenceType: z.string().max(50).optional(),
    referenceId: z.string().uuid().optional(),
    receipt: z.string().max(100).optional(),
    metadata: z.record(z.any()).optional(),
});

// Query schemas
export const AccountQuerySchema = z.object({
    type: AccountTypeSchema.optional(),
    isActive: z.coerce.boolean().optional(),
});

export const CategoryQuerySchema = z.object({
    type: CategoryTypeSchema.optional(),
    parentCategoryId: z.string().uuid().optional(),
    isActive: z.coerce.boolean().optional(),
});

export const TransactionQuerySchema = z.object({
    accountId: z.string().uuid().optional(),
    categoryId: z.string().uuid().optional(),
    type: TransactionTypeSchema.optional(),
    status: TransactionStatusSchema.optional(),
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
    referenceType: z.string().optional(),
    referenceId: z.string().uuid().optional(),
});

// Type exports
export type Account = z.infer<typeof AccountSchema>;
export type Category = z.infer<typeof CategorySchema>;
export type Transaction = z.infer<typeof TransactionSchema>;

export type CreateAccountRequest = z.infer<typeof CreateAccountRequestSchema>;
export type UpdateAccountRequest = z.infer<typeof UpdateAccountRequestSchema>;
export type CreateCategoryRequest = z.infer<typeof CreateCategoryRequestSchema>;
export type UpdateCategoryRequest = z.infer<typeof UpdateCategoryRequestSchema>;
export type CreateTransactionRequest = z.infer<typeof CreateTransactionRequestSchema>;
export type UpdateTransactionRequest = z.infer<typeof UpdateTransactionRequestSchema>;

export type AccountQuery = z.infer<typeof AccountQuerySchema>;
export type CategoryQuery = z.infer<typeof CategoryQuerySchema>;
export type TransactionQuery = z.infer<typeof TransactionQuerySchema>;

export type PaginatedResponse<T> = {
    data: T[];
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
};