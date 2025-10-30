import { 
  Controller, 
  Get, 
  Post, 
  Patch, 
  Delete,
  Body, 
  Param,
  Query,
  Headers,
  HttpCode,
  HttpStatus 
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader, ApiParam, ApiBearerAuth } from '@nestjs/swagger';
import { UserService } from '../services/user.service';
import { ValidationHelper } from '../utils/validation';
import {
  CreateUserRequestSchema,
  UpdateUserRequestSchema,
  AssignRolesRequestSchema,
  CreateUserRequest,
  UpdateUserRequest,
  AssignRolesRequest,
  UserResponse,
  PaginatedResponse,
} from '../schemas/auth.schemas';
import { PaginationQuerySchema } from '../schemas/common.schemas';
import { UserStatus } from '../entities/user.entity';

@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get()
  @ApiOperation({ summary: 'Get paginated list of users' })
  @ApiHeader({ name: 'x-tenant-id', required: true })
  @ApiResponse({ status: 200, description: 'Users retrieved successfully' })
  async getUsers(
    @Query() query: unknown,
    @Headers('x-tenant-id') tenantId: string,
  ): Promise<PaginatedResponse<UserResponse>> {
    const paginationQuery = ValidationHelper.validateQuery(PaginationQuerySchema, query);
    
    // Extract filters from query
    const filters: { role?: string; status?: UserStatus } = {};
    if (typeof query === 'object' && query !== null) {
      const queryObj = query as any;
      if (queryObj.role) filters.role = queryObj.role;
      if (queryObj.status) filters.status = queryObj.status;
    }
    
    return this.userService.findUsers(paginationQuery, tenantId, filters);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new user (admin only)' })
  @ApiHeader({ name: 'x-tenant-id', required: true })
  @ApiHeader({ name: 'x-user-id', required: true })
  @ApiResponse({ status: 201, description: 'User created successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 409, description: 'User already exists' })
  async createUser(
    @Body() body: unknown,
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-user-id') createdBy: string,
  ): Promise<UserResponse> {
    const createUserDto = ValidationHelper.validateBody(CreateUserRequestSchema, body);
    
    return this.userService.createUser(createUserDto, tenantId, createdBy);
  }

  @Get('me')
  @ApiOperation({ summary: 'Get current user profile' })
  @ApiHeader({ name: 'x-tenant-id', required: true })
  @ApiHeader({ name: 'x-user-id', required: true })
  @ApiResponse({ status: 200, description: 'User profile retrieved successfully' })
  async getCurrentUser(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-user-id') userId: string,
  ): Promise<UserResponse> {
    const user = await this.userService.findById(userId, tenantId);
    if (!user) {
      throw new Error('User not found');
    }
    
    return {
      id: user.id,
      tenantId: user.tenantId,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      status: user.status,
      locale: user.locale,
      lastLoginAt: user.lastLoginAt,
      failedLoginAttempts: user.failedLoginAttempts,
      lockedUntil: user.lockedUntil,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  @Patch('me')
  @ApiOperation({ summary: 'Update current user profile' })
  @ApiHeader({ name: 'x-tenant-id', required: true })
  @ApiHeader({ name: 'x-user-id', required: true })
  @ApiResponse({ status: 200, description: 'Profile updated successfully' })
  async updateCurrentUser(
    @Body() body: unknown,
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-user-id') userId: string,
  ): Promise<UserResponse> {
    const updateUserDto = ValidationHelper.validateBody(UpdateUserRequestSchema, body);
    
    return this.userService.updateUser(userId, updateUserDto, tenantId, userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get user by ID' })
  @ApiHeader({ name: 'x-tenant-id', required: true })
  @ApiParam({ name: 'id', description: 'User ID' })
  @ApiResponse({ status: 200, description: 'User retrieved successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async getUserById(
    @Param('id') id: string,
    @Headers('x-tenant-id') tenantId: string,
  ): Promise<UserResponse> {
    const user = await this.userService.findById(id, tenantId);
    if (!user) {
      throw new Error('User not found');
    }
    
    return {
      id: user.id,
      tenantId: user.tenantId,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      status: user.status,
      locale: user.locale,
      lastLoginAt: user.lastLoginAt,
      failedLoginAttempts: user.failedLoginAttempts,
      lockedUntil: user.lockedUntil,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update user' })
  @ApiHeader({ name: 'x-tenant-id', required: true })
  @ApiHeader({ name: 'x-user-id', required: true })
  @ApiParam({ name: 'id', description: 'User ID' })
  @ApiResponse({ status: 200, description: 'User updated successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async updateUser(
    @Param('id') id: string,
    @Body() body: unknown,
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-user-id') updatedBy: string,
  ): Promise<UserResponse> {
    const updateUserDto = ValidationHelper.validateBody(UpdateUserRequestSchema, body);
    
    return this.userService.updateUser(id, updateUserDto, tenantId, updatedBy);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete user (soft delete)' })
  @ApiHeader({ name: 'x-tenant-id', required: true })
  @ApiHeader({ name: 'x-user-id', required: true })
  @ApiParam({ name: 'id', description: 'User ID' })
  @ApiResponse({ status: 204, description: 'User deleted successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async deleteUser(
    @Param('id') id: string,
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-user-id') deletedBy: string,
  ): Promise<void> {
    return this.userService.deleteUser(id, tenantId, deletedBy);
  }

  @Post(':id/roles')
  @ApiOperation({ summary: 'Assign roles to user' })
  @ApiHeader({ name: 'x-tenant-id', required: true })
  @ApiHeader({ name: 'x-user-id', required: true })
  @ApiParam({ name: 'id', description: 'User ID' })
  @ApiResponse({ status: 200, description: 'Roles assigned successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async assignRoles(
    @Param('id') id: string,
    @Body() body: unknown,
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-user-id') assignedBy: string,
  ): Promise<void> {
    const assignRolesDto = ValidationHelper.validateBody(AssignRolesRequestSchema, body);
    
    return this.userService.assignRolesToUser(
      id,
      assignRolesDto.roleIds,
      tenantId,
      assignedBy,
    );
  }
}