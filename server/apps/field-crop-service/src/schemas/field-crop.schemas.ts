import { z } from 'zod';
import { TenantEntitySchema, PolygonSchema } from './common.schemas';

// Enums
export const CropScheduleStatusSchema = z.enum(['PLANNED', 'PLANTED', 'GROWING', 'HARVESTED', 'CANCELLED']);
export const OperationTypeSchema = z.enum(['PLANTING', 'IRRIGATION', 'FERTILIZATION', 'PESTICIDE', 'HARVEST', 'OTHER']);

// Field entity schema
export const FieldSchema = TenantEntitySchema.extend({
  name: z.string().min(1).max(100),
  geom: PolygonSchema,
  areaHa: z.number().min(0),
  soilType: z.string().max(50).optional(),
  metadata: z.record(z.any()).optional(),
});

// Crop entity schema
export const CropSchema = TenantEntitySchema.extend({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  category: z.string().max(50).optional(),
  metadata: z.record(z.any()).optional(),
});

// Variety entity schema
export const VarietySchema = z.object({
  id: z.string().uuid(),
  cropId: z.string().uuid(),
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  maturityDays: z.number().int().min(1).optional(),
  yieldPotential: z.number().min(0).optional(),
  metadata: z.record(z.any()).optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

// Crop schedule entity schema
export const CropScheduleSchema = TenantEntitySchema.extend({
  fieldId: z.string().uuid(),
  cropId: z.string().uuid(),
  varietyId: z.string().uuid().optional(),
  season: z.string().min(1).max(50),
  plantingDate: z.date(),
  expectedHarvestDate: z.date(),
  actualHarvestDate: z.date().optional(),
  status: CropScheduleStatusSchema,
  notes: z.string().max(1000).optional(),
  metadata: z.record(z.any()).optional(),
});

// Operation entity schema
export const OperationSchema = TenantEntitySchema.extend({
  scheduleId: z.string().uuid(),
  type: OperationTypeSchema,
  date: z.date(),
  notes: z.string().max(1000).optional(),
  cost: z.number().min(0).optional(),
  duration: z.number().min(0).optional(), // in hours
  weather: z.string().max(100).optional(),
  metadata: z.record(z.any()).optional(),
});

// Attachment entity schema
export const AttachmentSchema = z.object({
  id: z.string().uuid(),
  operationId: z.string().uuid(),
  filename: z.string().min(1).max(255),
  mimeType: z.string().min(1).max(100),
  size: z.number().int().min(0),
  data: z.instanceof(Buffer),
  metadata: z.record(z.any()).optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

// Request DTOs
export const CreateFieldRequestSchema = z.object({
  name: z.string().min(1).max(100),
  geometry: PolygonSchema,
  soilType: z.string().max(50).optional(),
  metadata: z.record(z.any()).optional(),
});

export const UpdateFieldRequestSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  geom: PolygonSchema.optional(),
  soilType: z.string().max(50).optional(),
  metadata: z.record(z.any()).optional(),
});

export const CreateCropRequestSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  category: z.string().max(50).optional(),
  metadata: z.record(z.any()).optional(),
});

export const UpdateCropRequestSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  category: z.string().max(50).optional(),
  metadata: z.record(z.any()).optional(),
});

export const CreateVarietyRequestSchema = z.object({
  cropId: z.string().uuid(),
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  maturityDays: z.number().int().min(1).optional(),
  yieldPotential: z.number().min(0).optional(),
  metadata: z.record(z.any()).optional(),
});

export const UpdateVarietyRequestSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  maturityDays: z.number().int().min(1).optional(),
  yieldPotential: z.number().min(0).optional(),
  metadata: z.record(z.any()).optional(),
});

export const CreateCropScheduleRequestSchema = z.object({
  fieldId: z.string().uuid(),
  cropId: z.string().uuid(),
  varietyId: z.string().uuid().optional(),
  season: z.string().min(1).max(50),
  plantingDate: z.string().datetime(),
  expectedHarvestDate: z.string().datetime(),
  notes: z.string().max(1000).optional(),
  metadata: z.record(z.any()).optional(),
}).refine(
  (data) => new Date(data.plantingDate) < new Date(data.expectedHarvestDate),
  {
    message: 'Planting date must be before expected harvest date',
    path: ['expectedHarvestDate'],
  }
);

export const UpdateCropScheduleRequestSchema = z.object({
  season: z.string().min(1).max(50).optional(),
  plantingDate: z.string().datetime().optional(),
  expectedHarvestDate: z.string().datetime().optional(),
  actualHarvestDate: z.string().datetime().optional(),
  status: CropScheduleStatusSchema.optional(),
  notes: z.string().max(1000).optional(),
  metadata: z.record(z.any()).optional(),
});

export const CreateOperationRequestSchema = z.object({
  scheduleId: z.string().uuid(),
  type: OperationTypeSchema,
  date: z.string().datetime(),
  notes: z.string().max(1000).optional(),
  cost: z.number().min(0).optional(),
  duration: z.number().min(0).optional(),
  weather: z.string().max(100).optional(),
  metadata: z.record(z.any()).optional(),
});

export const UpdateOperationRequestSchema = z.object({
  type: OperationTypeSchema.optional(),
  date: z.string().datetime().optional(),
  notes: z.string().max(1000).optional(),
  cost: z.number().min(0).optional(),
  duration: z.number().min(0).optional(),
  weather: z.string().max(100).optional(),
  metadata: z.record(z.any()).optional(),
});

// Query schemas
export const FieldQuerySchema = z.object({
  bbox: z.string().optional(), // Format: "minLon,minLat,maxLon,maxLat"
  name: z.string().optional(),
  soilType: z.string().optional(),
});

export const CropScheduleQuerySchema = z.object({
  fieldId: z.string().uuid().optional(),
  cropId: z.string().uuid().optional(),
  season: z.string().optional(),
  status: CropScheduleStatusSchema.optional(),
});

export const OperationQuerySchema = z.object({
  scheduleId: z.string().uuid().optional(),
  type: OperationTypeSchema.optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
});

export const VarietyQuerySchema = z.object({
  cropId: z.string().uuid().optional(),
});

// Type exports
export type Field = z.infer<typeof FieldSchema>;
export type Crop = z.infer<typeof CropSchema>;
export type Variety = z.infer<typeof VarietySchema>;
export type CropSchedule = z.infer<typeof CropScheduleSchema>;
export type Operation = z.infer<typeof OperationSchema>;
export type Attachment = z.infer<typeof AttachmentSchema>;

export type CreateFieldRequest = z.infer<typeof CreateFieldRequestSchema>;
export type UpdateFieldRequest = z.infer<typeof UpdateFieldRequestSchema>;
export type CreateCropRequest = z.infer<typeof CreateCropRequestSchema>;
export type UpdateCropRequest = z.infer<typeof UpdateCropRequestSchema>;
export type CreateVarietyRequest = z.infer<typeof CreateVarietyRequestSchema>;
export type UpdateVarietyRequest = z.infer<typeof UpdateVarietyRequestSchema>;
export type CreateCropScheduleRequest = z.infer<typeof CreateCropScheduleRequestSchema>;
export type UpdateCropScheduleRequest = z.infer<typeof UpdateCropScheduleRequestSchema>;
export type CreateOperationRequest = z.infer<typeof CreateOperationRequestSchema>;
export type UpdateOperationRequest = z.infer<typeof UpdateOperationRequestSchema>;

export type FieldQuery = z.infer<typeof FieldQuerySchema>;
export type CropScheduleQuery = z.infer<typeof CropScheduleQuerySchema>;
export type OperationQuery = z.infer<typeof OperationQuerySchema>;
export type VarietyQuery = z.infer<typeof VarietyQuerySchema>;

export type CropScheduleStatus = z.infer<typeof CropScheduleStatusSchema>;
export type OperationType = z.infer<typeof OperationTypeSchema>;