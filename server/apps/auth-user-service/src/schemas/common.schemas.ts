import { z } from 'zod';

// Base entity schema with common fields
export const BaseEntitySchema = z.object({
  id: z.string().uuid(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

// Tenant-scoped entity schema
export const TenantEntitySchema = BaseEntitySchema.extend({
  tenantId: z.string().uuid(),
});

// Common validation patterns
export const EmailSchema = z.string().email();
export const PasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Password must contain uppercase, lowercase, and number');

export const UUIDSchema = z.string().uuid();

// Status enums
export const UserStatusSchema = z.enum(['ACTIVE', 'INACTIVE', 'LOCKED']);

// Pagination
export const PaginationQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

// Paginated response wrapper
export const PaginatedResponseSchema = <T extends z.ZodTypeAny>(itemSchema: T) =>
  z.object({
    data: z.array(itemSchema),
    total: z.number().int().min(0),
    limit: z.number().int().min(1),
    offset: z.number().int().min(0),
    hasMore: z.boolean(),
  });

// Error response format
export const ErrorResponseSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.record(z.any()).optional(),
    traceId: z.string().uuid(),
  }),
});

// Health check responses
export const HealthCheckSchema = z.object({
  status: z.enum(['ok', 'error']),
  timestamp: z.string().datetime(),
  uptime: z.number(),
  version: z.string(),
});

export const ServiceInfoSchema = z.object({
  name: z.string(),
  version: z.string(),
  buildTime: z.string().datetime(),
  gitSha: z.string(),
  environment: z.string(),
});

// Type exports
export type BaseEntity = z.infer<typeof BaseEntitySchema>;
export type TenantEntity = z.infer<typeof TenantEntitySchema>;
export type PaginationQuery = z.infer<typeof PaginationQuerySchema>;
export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;
export type HealthCheck = z.infer<typeof HealthCheckSchema>;
export type ServiceInfo = z.infer<typeof ServiceInfoSchema>;