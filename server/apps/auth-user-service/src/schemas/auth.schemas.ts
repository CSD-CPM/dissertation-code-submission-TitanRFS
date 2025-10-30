import { z } from 'zod';
import { TenantEntitySchema, EmailSchema, PasswordSchema, UserStatusSchema } from './common.schemas';

// User entity schema
export const UserSchema = TenantEntitySchema.extend({
  email: EmailSchema,
  passwordHash: z.string(),
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  status: UserStatusSchema,
  locale: z.string().optional(),
  lastLoginAt: z.date().optional(),
  failedLoginAttempts: z.number().int().min(0).default(0),
  lockedUntil: z.date().optional(),
});

// Role entity schema
export const RoleSchema = TenantEntitySchema.extend({
  name: z.string().min(1).max(50),
  description: z.string().max(255).optional(),
});

// Permission entity schema
export const PermissionSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(100),
  description: z.string().max(255).optional(),
  resource: z.string().min(1).max(50),
  action: z.string().min(1).max(50),
  createdAt: z.date(),
  updatedAt: z.date(),
});

// User-Role relationship
export const UserRoleSchema = z.object({
  userId: z.string().uuid(),
  roleId: z.string().uuid(),
  assignedAt: z.date(),
  assignedBy: z.string().uuid(),
});

// Role-Permission relationship
export const RolePermissionSchema = z.object({
  roleId: z.string().uuid(),
  permissionId: z.string().uuid(),
  grantedAt: z.date(),
  grantedBy: z.string().uuid(),
});

// Refresh token schema
export const RefreshTokenSchema = TenantEntitySchema.extend({
  userId: z.string().uuid(),
  token: z.string(),
  expiresAt: z.date(),
  isRevoked: z.boolean().default(false),
  revokedAt: z.date().optional(),
  revokedBy: z.string().uuid().optional(),
});

// Audit log schema
export const AuditLogSchema = TenantEntitySchema.extend({
  actorId: z.string().uuid(),
  action: z.string().min(1).max(100),
  entityType: z.string().min(1).max(50),
  entityId: z.string().uuid().optional(),
  oldValues: z.record(z.any()).optional(),
  newValues: z.record(z.any()).optional(),
  ipAddress: z.string().optional(),
  userAgent: z.string().optional(),
});

// JWT payload schema
export const JWTPayloadSchema = z.object({
  sub: z.string().uuid(), // User ID
  tenantId: z.string().uuid(),
  roles: z.array(z.string()),
  scopes: z.array(z.string()),
  iss: z.string(),
  exp: z.number(),
  iat: z.number(),
});

// Request DTOs
export const RegisterRequestSchema = z.object({
  email: EmailSchema,
  password: PasswordSchema,
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  locale: z.string().optional(),
});

export const LoginRequestSchema = z.object({
  email: EmailSchema,
  password: z.string().min(1),
});

export const RefreshTokenRequestSchema = z.object({
  refreshToken: z.string().min(1),
});

export const IntrospectRequestSchema = z.object({
  token: z.string().min(1),
});

export const CreateUserRequestSchema = z.object({
  email: EmailSchema,
  password: PasswordSchema,
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  locale: z.string().optional(),
  roleIds: z.array(z.string().uuid()).optional(),
});

export const UpdateUserRequestSchema = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  locale: z.string().optional(),
  status: UserStatusSchema.optional(),
});

export const CreateRoleRequestSchema = z.object({
  name: z.string().min(1).max(50),
  description: z.string().max(255).optional(),
  permissionIds: z.array(z.string().uuid()).optional(),
});

export const UpdateRoleRequestSchema = z.object({
  name: z.string().min(1).max(50).optional(),
  description: z.string().max(255).optional(),
});

export const AssignRolesRequestSchema = z.object({
  roleIds: z.array(z.string().uuid()),
});

export const AssignPermissionsRequestSchema = z.object({
  permissionIds: z.array(z.string().uuid()),
});

// Response DTOs
export const UserResponseSchema = UserSchema.omit({ passwordHash: true });

export const AuthResponseSchema = z.object({
  user: UserResponseSchema,
  tokens: z.object({
    accessToken: z.string(),
    refreshToken: z.string(),
    expiresIn: z.number(),
  }),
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
export type User = z.infer<typeof UserSchema>;
export type UserResponse = z.infer<typeof UserResponseSchema>;
export type Role = z.infer<typeof RoleSchema>;
export type Permission = z.infer<typeof PermissionSchema>;
export type RefreshToken = z.infer<typeof RefreshTokenSchema>;
export type AuditLog = z.infer<typeof AuditLogSchema>;
export type JWTPayload = z.infer<typeof JWTPayloadSchema>;

export type RegisterRequest = z.infer<typeof RegisterRequestSchema>;
export type LoginRequest = z.infer<typeof LoginRequestSchema>;
export type RefreshTokenRequest = z.infer<typeof RefreshTokenRequestSchema>;
export type IntrospectRequest = z.infer<typeof IntrospectRequestSchema>;
export type CreateUserRequest = z.infer<typeof CreateUserRequestSchema>;
export type UpdateUserRequest = z.infer<typeof UpdateUserRequestSchema>;
export type CreateRoleRequest = z.infer<typeof CreateRoleRequestSchema>;
export type UpdateRoleRequest = z.infer<typeof UpdateRoleRequestSchema>;
export type AssignRolesRequest = z.infer<typeof AssignRolesRequestSchema>;
export type AssignPermissionsRequest = z.infer<typeof AssignPermissionsRequestSchema>;

export type AuthResponse = z.infer<typeof AuthResponseSchema>;
export type IntrospectResponse = z.infer<typeof IntrospectResponseSchema>;

// Paginated response type
export type PaginatedResponse<T> = {
  data: T[];
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
};