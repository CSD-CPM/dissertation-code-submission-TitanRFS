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
import { RoleService } from '../services/role.service';
import { ValidationHelper } from '../utils/validation';
import {
  CreateRoleRequestSchema,
  UpdateRoleRequestSchema,
  AssignPermissionsRequestSchema,
  CreateRoleRequest,
  UpdateRoleRequest,
  AssignPermissionsRequest,
  PaginatedResponse,
} from '../schemas/auth.schemas';
import { PaginationQuerySchema } from '../schemas/common.schemas';
import { Role } from '../entities/role.entity';
import { Permission } from '../entities/permission.entity';

@ApiTags('roles')
@ApiBearerAuth()
@Controller('roles')
export class RoleController {
  constructor(private readonly roleService: RoleService) {}

  @Get()
  @ApiOperation({ summary: 'Get paginated list of roles' })
  @ApiHeader({ name: 'x-tenant-id', required: true })
  @ApiResponse({ status: 200, description: 'Roles retrieved successfully' })
  async getRoles(
    @Query() query: unknown,
    @Headers('x-tenant-id') tenantId: string,
  ): Promise<PaginatedResponse<Role>> {
    const paginationQuery = ValidationHelper.validateQuery(PaginationQuerySchema, query);
    
    return this.roleService.findRoles(paginationQuery, tenantId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new role' })
  @ApiHeader({ name: 'x-tenant-id', required: true })
  @ApiHeader({ name: 'x-user-id', required: true })
  @ApiResponse({ status: 201, description: 'Role created successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 409, description: 'Role already exists' })
  async createRole(
    @Body() body: unknown,
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-user-id') createdBy: string,
  ): Promise<Role> {
    const createRoleDto = ValidationHelper.validateBody(CreateRoleRequestSchema, body);
    
    return this.roleService.createRole(createRoleDto, tenantId, createdBy);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get role by ID' })
  @ApiHeader({ name: 'x-tenant-id', required: true })
  @ApiParam({ name: 'id', description: 'Role ID' })
  @ApiResponse({ status: 200, description: 'Role retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Role not found' })
  async getRoleById(
    @Param('id') id: string,
    @Headers('x-tenant-id') tenantId: string,
  ): Promise<Role> {
    const role = await this.roleService.findById(id, tenantId);
    if (!role) {
      throw new Error('Role not found');
    }
    
    return role;
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update role' })
  @ApiHeader({ name: 'x-tenant-id', required: true })
  @ApiHeader({ name: 'x-user-id', required: true })
  @ApiParam({ name: 'id', description: 'Role ID' })
  @ApiResponse({ status: 200, description: 'Role updated successfully' })
  @ApiResponse({ status: 404, description: 'Role not found' })
  async updateRole(
    @Param('id') id: string,
    @Body() body: unknown,
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-user-id') updatedBy: string,
  ): Promise<Role> {
    const updateRoleDto = ValidationHelper.validateBody(UpdateRoleRequestSchema, body);
    
    return this.roleService.updateRole(id, updateRoleDto, tenantId, updatedBy);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete role' })
  @ApiHeader({ name: 'x-tenant-id', required: true })
  @ApiHeader({ name: 'x-user-id', required: true })
  @ApiParam({ name: 'id', description: 'Role ID' })
  @ApiResponse({ status: 204, description: 'Role deleted successfully' })
  @ApiResponse({ status: 404, description: 'Role not found' })
  @ApiResponse({ status: 400, description: 'Role is assigned to users' })
  async deleteRole(
    @Param('id') id: string,
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-user-id') deletedBy: string,
  ): Promise<void> {
    return this.roleService.deleteRole(id, tenantId, deletedBy);
  }

  @Post(':id/permissions')
  @ApiOperation({ summary: 'Assign permissions to role' })
  @ApiHeader({ name: 'x-tenant-id', required: true })
  @ApiHeader({ name: 'x-user-id', required: true })
  @ApiParam({ name: 'id', description: 'Role ID' })
  @ApiResponse({ status: 200, description: 'Permissions assigned successfully' })
  @ApiResponse({ status: 404, description: 'Role not found' })
  async assignPermissions(
    @Param('id') id: string,
    @Body() body: unknown,
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-user-id') assignedBy: string,
  ): Promise<void> {
    const assignPermissionsDto = ValidationHelper.validateBody(AssignPermissionsRequestSchema, body);
    
    return this.roleService.assignPermissionsToRole(
      id,
      assignPermissionsDto.permissionIds,
      tenantId,
      assignedBy,
    );
  }

  @Get(':id/permissions')
  @ApiOperation({ summary: 'Get role permissions' })
  @ApiHeader({ name: 'x-tenant-id', required: true })
  @ApiParam({ name: 'id', description: 'Role ID' })
  @ApiResponse({ status: 200, description: 'Role permissions retrieved successfully' })
  async getRolePermissions(
    @Param('id') id: string,
    @Headers('x-tenant-id') tenantId: string,
  ): Promise<Permission[]> {
    return this.roleService.getRolePermissions(id, tenantId);
  }
}