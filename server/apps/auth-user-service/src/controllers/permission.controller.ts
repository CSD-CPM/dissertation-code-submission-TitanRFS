import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { PermissionService } from '../services/permission.service';
import { Permission } from '../entities/permission.entity';

@ApiTags('permissions')
@ApiBearerAuth()
@Controller('permissions')
export class PermissionController {
  constructor(private readonly permissionService: PermissionService) {}

  @Get()
  @ApiOperation({ summary: 'Get all permissions' })
  @ApiQuery({ name: 'resource', required: false, description: 'Filter by resource' })
  @ApiResponse({ status: 200, description: 'Permissions retrieved successfully' })
  async getPermissions(
    @Query('resource') resource?: string,
  ): Promise<Permission[]> {
    if (resource) {
      return this.permissionService.getPermissionsByResource(resource);
    }
    
    return this.permissionService.getAllPermissions();
  }
}