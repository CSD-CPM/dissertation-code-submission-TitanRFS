import { z } from 'zod';

// Base entity schema with common fields
export const BaseEntitySchema = z.object({
  id: z.string().uuid(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

// Common validation patterns
export const UUIDSchema = z.string().uuid();

// Pagination
export const PaginationQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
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

// Gateway-specific schemas
export const ProxyRequestSchema = z.object({
  method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']),
  path: z.string(),
  headers: z.record(z.string()).optional(),
  query: z.record(z.any()).optional(),
  body: z.any().optional(),
});

export const ServiceRouteSchema = z.object({
  service: z.string(),
  baseUrl: z.string().url(),
  pathPrefix: z.string(),
  timeout: z.number().optional(),
  retries: z.number().optional(),
});

// Rate limiting schemas
export const RateLimitConfigSchema = z.object({
  windowMs: z.number().positive(),
  max: z.number().positive(),
  message: z.string().optional(),
});

// JWT introspection schemas
export const IntrospectRequestSchema = z.object({
  token: z.string().min(1),
});

export const IntrospectResponseSchema = z.object({
  active: z.boolean(),
  sub: z.string().uuid().optional(),
  roles: z.array(z.string()).optional(),
  tenantId: z.string().uuid().optional(),
  exp: z.number().optional(),
  scopes: z.array(z.string()).optional(),
});

// Type exports
export type BaseEntity = z.infer<typeof BaseEntitySchema>;
export type PaginationQuery = z.infer<typeof PaginationQuerySchema>;
export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;
export type HealthCheck = z.infer<typeof HealthCheckSchema>;
export type ServiceInfo = z.infer<typeof ServiceInfoSchema>;
export type ProxyRequest = z.infer<typeof ProxyRequestSchema>;
export type ServiceRoute = z.infer<typeof ServiceRouteSchema>;
export type RateLimitConfig = z.infer<typeof RateLimitConfigSchema>;
export type IntrospectRequest = z.infer<typeof IntrospectRequestSchema>;
export type IntrospectResponse = z.infer<typeof IntrospectResponseSchema>;