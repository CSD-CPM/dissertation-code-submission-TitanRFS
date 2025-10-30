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

// Pagination
export const PaginationQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

// GeoJSON schemas
export const PointSchema = z.object({
  type: z.literal('Point'),
  coordinates: z.tuple([z.number(), z.number()]), // [longitude, latitude]
});

export const PolygonSchema = z.object({
  type: z.literal('Polygon'),
  coordinates: z.array(z.array(z.tuple([z.number(), z.number()]))), // Array of linear rings
});

// Bounding box for spatial queries
export const BoundingBoxSchema = z.object({
  minLon: z.coerce.number().min(-180).max(180),
  minLat: z.coerce.number().min(-90).max(90),
  maxLon: z.coerce.number().min(-180).max(180),
  maxLat: z.coerce.number().min(-90).max(90),
}).refine(
  (data) => data.minLon < data.maxLon && data.minLat < data.maxLat,
  {
    message: 'Invalid bounding box: min values must be less than max values',
  }
);

// Coordinate pair
export const CoordinateSchema = z.object({
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
});

// Area calculation response
export const AreaResponseSchema = z.object({
  areaHa: z.number().min(0),
});

// Centroid response
export const CentroidResponseSchema = z.object({
  centroid: CoordinateSchema,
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

// Error response format
export const ErrorResponseSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.record(z.any()).optional(),
    traceId: z.string().uuid(),
  }),
});

// Type exports
export type BaseEntity = z.infer<typeof BaseEntitySchema>;
export type TenantEntity = z.infer<typeof TenantEntitySchema>;
export type PaginationQuery = z.infer<typeof PaginationQuerySchema>;
export type Point = z.infer<typeof PointSchema>;
export type Polygon = z.infer<typeof PolygonSchema>;
export type BoundingBox = z.infer<typeof BoundingBoxSchema>;
export type Coordinate = z.infer<typeof CoordinateSchema>;
export type AreaResponse = z.infer<typeof AreaResponseSchema>;
export type CentroidResponse = z.infer<typeof CentroidResponseSchema>;
export type HealthCheck = z.infer<typeof HealthCheckSchema>;
export type ServiceInfo = z.infer<typeof ServiceInfoSchema>;
export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;

// Paginated response type
export type PaginatedResponse<T> = {
  data: T[];
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
};