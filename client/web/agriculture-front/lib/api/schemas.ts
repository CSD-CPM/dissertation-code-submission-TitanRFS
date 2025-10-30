import { z } from "zod"

// Base schemas
export const TenantEntitySchema = z.object({
  id: z.string().uuid(),
  tenantId: z.string().uuid(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
})

export const EmailSchema = z.string().email()
export const PasswordSchema = z.string().min(8).max(255)

// Auth schemas
export const UserSchema = TenantEntitySchema.extend({
  email: EmailSchema,
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  status: z.enum(['ACTIVE', 'INACTIVE', 'LOCKED']),
  locale: z.string().nullable().optional(),
  lastLoginAt: z.string().datetime().nullable().optional(),
  failedLoginAttempts: z.number().optional(),
  lockedUntil: z.string().datetime().nullable().optional(),
  roles: z.array(z.string()).optional(),
})

export const LoginCredentialsSchema = z.object({
  email: EmailSchema,
  password: z.string().min(1),
})

export const RegisterDataSchema = z.object({
  email: EmailSchema,
  password: PasswordSchema,
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  locale: z.string().optional(),
})

export const UpdateUserProfileSchema = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  locale: z.string().optional(),
})

export const TokensSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  expiresIn: z.number().optional(),
})

export const AuthResponseSchema = z.object({
  user: UserSchema,
  tokens: TokensSchema,
})

export const RefreshTokenRequestSchema = z.object({
  refreshToken: z.string().min(1),
})

// Field & Crop schemas
export const PointSchema = z.array(z.number()).length(2)
export const PolygonSchema = z.object({
  type: z.literal("Polygon"),
  coordinates: z.array(z.array(PointSchema)),
})

export const FieldSchema = TenantEntitySchema.extend({
  name: z.string().min(1).max(100),
  geom: PolygonSchema,
  areaHa: z.number().min(0),
  soilType: z.string().max(50).optional(),
  metadata: z.record(z.any()).optional(),
})

export const CropSchema = TenantEntitySchema.extend({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  category: z.string().max(50).optional(),
  metadata: z.record(z.any()).optional(),
})

export const CropScheduleSchema = TenantEntitySchema.extend({
  fieldId: z.string().uuid(),
  cropId: z.string().uuid(),
  varietyId: z.string().uuid().optional(),
  season: z.string().min(1).max(50),
  plantingDate: z.string().datetime(),
  expectedHarvestDate: z.string().datetime(),
  actualHarvestDate: z.string().datetime().optional(),
  status: z.enum(['PLANNED', 'PLANTED', 'GROWING', 'HARVESTED', 'CANCELLED']),
  notes: z.string().max(1000).optional(),
  metadata: z.record(z.any()).optional(),
})

export const CreateFieldRequestSchema = z.object({
  name: z.string().min(1).max(100),
  geom: PolygonSchema,
  soilType: z.string().max(50).optional(),
  metadata: z.record(z.any()).optional(),
})

export const UpdateFieldRequestSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  geom: PolygonSchema.optional(),
  soilType: z.string().max(50).optional(),
  metadata: z.record(z.any()).optional(),
})

// Staff & Task schemas
export const StaffSchema = TenantEntitySchema.extend({
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  email: EmailSchema.optional(),
  phone: z.string().max(20).optional(),
  position: z.string().max(100).optional(),
  hourlyRate: z.number().min(0).optional(),
  skills: z.array(z.string()).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE']),
})

export const TaskSchema = TenantEntitySchema.extend({
  title: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  assignedTo: z.string().uuid().optional(),
  fieldId: z.string().uuid().optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
  status: z.enum(['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']),
  scheduledDate: z.string().datetime(),
  dueDate: z.string().datetime().optional(),
  completedAt: z.string().datetime().optional(),
  estimatedHours: z.number().min(0).optional(),
  actualHours: z.number().min(0).optional(),
})

// Equipment & Inventory schemas
export const EquipmentSchema = TenantEntitySchema.extend({
  name: z.string().min(1).max(100),
  type: z.string().max(50),
  brand: z.string().max(100).optional(),
  model: z.string().max(100).optional(),
  serialNumber: z.string().max(100).optional(),
  purchaseDate: z.string().datetime().optional(),
  purchasePrice: z.number().min(0).optional(),
  status: z.enum(['ACTIVE', 'MAINTENANCE', 'REPAIR', 'RETIRED']),
  location: z.string().max(200).optional(),
})

// Financial schemas
export const AccountSchema = TenantEntitySchema.extend({
  name: z.string().min(1).max(100),
  type: z.enum(['ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE']),
  code: z.string().max(20).optional(),
  balance: z.number(),
  parentAccountId: z.string().uuid().optional(),
})

export const TransactionSchema = TenantEntitySchema.extend({
  reference: z.string().max(50).optional(),
  description: z.string().max(255),
  date: z.string().datetime(),
  amount: z.number(),
  fromAccountId: z.string().uuid(),
  toAccountId: z.string().uuid(),
  categoryId: z.string().uuid().optional(),
})

// Weather schemas
export const WeatherDataSchema = z.object({
  id: z.string().uuid(),
  location: z.string().min(1).max(100),
  date: z.string().datetime(),
  timestamp: z.string().datetime(), // For compatibility
  temperature: z.number(),
  humidity: z.number().min(0).max(100),
  pressure: z.number().min(0).optional(),
  windSpeed: z.number().min(0),
  windDirection: z.union([z.number().min(0).max(360), z.string()]), // Can be number or direction string
  precipitation: z.number().min(0),
  condition: z.string().optional(), // Weather condition (sunny, cloudy, rainy, etc.)
  description: z.string().max(255).optional(),
  feelsLike: z.number().optional(), // Feels like temperature
  visibility: z.number().min(0).optional(), // Visibility in km
  uvIndex: z.number().min(0).optional(), // UV index
  dewPoint: z.number().optional(), // Dew point temperature
  cloudCover: z.number().min(0).max(100).optional(), // Cloud coverage percentage
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
})

// Type exports
export type User = z.infer<typeof UserSchema>
export type LoginCredentials = z.infer<typeof LoginCredentialsSchema>
export type RegisterData = z.infer<typeof RegisterDataSchema>
export type UpdateUserProfile = z.infer<typeof UpdateUserProfileSchema>
export type AuthResponse = z.infer<typeof AuthResponseSchema>
export type Tokens = z.infer<typeof TokensSchema>
export type RefreshTokenRequest = z.infer<typeof RefreshTokenRequestSchema>
export type Field = z.infer<typeof FieldSchema>
export type Crop = z.infer<typeof CropSchema>
export type CropSchedule = z.infer<typeof CropScheduleSchema>
export type CreateFieldRequest = z.infer<typeof CreateFieldRequestSchema>
export type UpdateFieldRequest = z.infer<typeof UpdateFieldRequestSchema>
export type Staff = z.infer<typeof StaffSchema>
export type WeatherData = z.infer<typeof WeatherDataSchema>

// Livestock schemas (not extending TenantEntitySchema to match service payloads)
export const LivestockSchema = z.object({
  id: z.string().uuid(),
  tagId: z.string().min(1).max(100),
  name: z.string().max(200).optional(),
  species: z.enum(['cattle','sheep','goat','buffalo','camel','pig','other']),
  breed: z.string().max(100).optional(),
  sex: z.enum(['male','female']),
  birthDate: z.string().datetime().optional(),
  purchaseDate: z.string().datetime().optional(),
  status: z.enum(['active','sold','deceased','culled','transferred']),
  location: z.string().max(200).optional(),
  weightKg: z.number().optional(),
  notes: z.string().optional(),
  groups: z.array(z.object({
    id: z.string().uuid(),
    name: z.string()
  })).optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
})

export const MilkProductionSchema = z.object({
  id: z.string().uuid(),
  livestockId: z.string().uuid(),
  date: z.string().datetime(),
  quantityLiters: z.number(),
  session: z.enum(['morning','noon','evening','other']).optional(),
  fatPercentage: z.number().optional(),
  proteinPercentage: z.number().optional(),
  notes: z.string().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
})

export const FeedRationSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(150),
  description: z.string().optional(),
  dryMatterPercent: z.number().optional(),
  ingredients: z.array(z.object({
    itemId: z.string().uuid().optional(),
    name: z.string(),
    percentage: z.number(),
  })),
  targetKgPerHeadPerDay: z.number().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
})

export const FeedingEventSchema = z.object({
  id: z.string().uuid(),
  livestockId: z.string().uuid(),
  rationId: z.string().uuid().optional(),
  dateTime: z.string().datetime(),
  quantityKg: z.number(),
  notes: z.string().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
})

export const FeedingScheduleSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(150),
  description: z.string().optional(),
  feedTimes: z.array(z.string()),
  rationId: z.string().uuid().optional(),
  targetKgPerFeeding: z.number().optional(),
  daysOfWeek: z.array(z.string()),
  groupId: z.string().uuid().optional(),
  group: z.object({
    id: z.string().uuid(),
    name: z.string()
  }).optional(),
  ration: FeedRationSchema.optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
})

// Additional schemas for livestock management
export const LivestockGroupSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(150),
  description: z.string().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
})

export const GroupMilkProductionSchema = z.object({
  id: z.string().uuid(),
  groupId: z.string().uuid(),
  date: z.string().datetime(),
  totalLiters: z.number().positive(),
  notes: z.string().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
})

export const CreateLivestockSchema = LivestockSchema.omit({ 
  id: true, 
  createdAt: true, 
  updatedAt: true, 
  groups: true 
})

export const UpdateLivestockSchema = CreateLivestockSchema.partial()

export const BulkCreateLivestockSchema = z.object({
  count: z.number().min(1).max(1000),
  tagPrefix: z.string().min(1).max(20),
  startNumber: z.number().min(1).default(1),
  species: z.enum(['cattle','sheep','goat','buffalo','camel','pig','other']),
  sex: z.enum(['male','female']),
  ageCategory: z.enum(['KID','LAMB','CALF','JUVENILE','ADULT','SENIOR','OTHER']).optional(),
  location: z.string().max(200).optional(),
  notes: z.string().optional(),
})

export const CreateMilkProductionSchema = MilkProductionSchema.omit({ 
  id: true, 
  createdAt: true, 
  updatedAt: true 
})

export const UpdateMilkProductionSchema = CreateMilkProductionSchema.partial()

export const CreateFeedRationSchema = FeedRationSchema.omit({ 
  id: true, 
  createdAt: true, 
  updatedAt: true 
})

export const UpdateFeedRationSchema = CreateFeedRationSchema.partial()

export const CreateFeedingEventSchema = FeedingEventSchema.omit({ 
  id: true, 
  createdAt: true, 
  updatedAt: true 
})

export const UpdateFeedingEventSchema = CreateFeedingEventSchema.partial()

export const CreateFeedingScheduleSchema = FeedingScheduleSchema.omit({ 
  id: true, 
  createdAt: true, 
  updatedAt: true,
  group: true,
  ration: true
})

export const UpdateFeedingScheduleSchema = CreateFeedingScheduleSchema.partial()

export const CreateLivestockGroupSchema = LivestockGroupSchema.omit({ 
  id: true, 
  createdAt: true, 
  updatedAt: true 
})

export const UpdateLivestockGroupSchema = CreateLivestockGroupSchema.partial()

export const GroupMemberUpdateSchema = z.object({
  addIds: z.array(z.string().uuid()).optional(),
  removeIds: z.array(z.string().uuid()).optional(),
})

export const CreateGroupMilkProductionSchema = GroupMilkProductionSchema.omit({ 
  id: true, 
  createdAt: true, 
  updatedAt: true 
})

// Export types
export type Livestock = z.infer<typeof LivestockSchema>
export type CreateLivestock = z.infer<typeof CreateLivestockSchema>
export type UpdateLivestock = z.infer<typeof UpdateLivestockSchema>
export type BulkCreateLivestock = z.infer<typeof BulkCreateLivestockSchema>

export type MilkProduction = z.infer<typeof MilkProductionSchema>
export type CreateMilkProduction = z.infer<typeof CreateMilkProductionSchema>
export type UpdateMilkProduction = z.infer<typeof UpdateMilkProductionSchema>

export type FeedRation = z.infer<typeof FeedRationSchema>
export type CreateFeedRation = z.infer<typeof CreateFeedRationSchema>
export type UpdateFeedRation = z.infer<typeof UpdateFeedRationSchema>

export type FeedingEvent = z.infer<typeof FeedingEventSchema>
export type CreateFeedingEvent = z.infer<typeof CreateFeedingEventSchema>
export type UpdateFeedingEvent = z.infer<typeof UpdateFeedingEventSchema>

export type FeedingSchedule = z.infer<typeof FeedingScheduleSchema>
export type CreateFeedingSchedule = z.infer<typeof CreateFeedingScheduleSchema>
export type UpdateFeedingSchedule = z.infer<typeof UpdateFeedingScheduleSchema>

export type LivestockGroup = z.infer<typeof LivestockGroupSchema>
export type CreateLivestockGroup = z.infer<typeof CreateLivestockGroupSchema>
export type UpdateLivestockGroup = z.infer<typeof UpdateLivestockGroupSchema>
export type GroupMemberUpdate = z.infer<typeof GroupMemberUpdateSchema>

export type GroupMilkProduction = z.infer<typeof GroupMilkProductionSchema>
export type CreateGroupMilkProduction = z.infer<typeof CreateGroupMilkProductionSchema>

// API Response wrapper
export const ApiResponseSchema = <T extends z.ZodType>(dataSchema: T) =>
  z.object({
    success: z.boolean(),
    data: dataSchema.optional(),
    message: z.string().optional(),
    errors: z.array(z.string()).optional(),
  })

export type ApiResponse<T> = {
  success: boolean
  data?: T
  message?: string
  errors?: string[]
}

// Pagination schemas
export const PaginationQuerySchema = z.object({
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(100).default(20),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
})

export const PaginatedResponseSchema = <T extends z.ZodType>(itemSchema: T) =>
  z.object({
    items: z.array(itemSchema),
    totalItems: z.number(),
    totalPages: z.number(),
    currentPage: z.number(),
    hasNextPage: z.boolean(),
    hasPreviousPage: z.boolean(),
  })

export type PaginationQuery = z.infer<typeof PaginationQuerySchema>
export type PaginatedResponse<T> = {
  items: T[]
  totalItems: number
  totalPages: number
  currentPage: number
  hasNextPage: boolean
  hasPreviousPage: boolean
}

