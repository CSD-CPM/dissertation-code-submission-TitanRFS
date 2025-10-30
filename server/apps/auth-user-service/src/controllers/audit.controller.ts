import { Controller, Get, Query, Headers } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { AuditService } from '../services/audit.service';
import { ValidationHelper } from '../utils/validation';
import { PaginationQuerySchema } from '../schemas/common.schemas';
import { AuditLog } from '../entities/audit-log.entity';

@ApiTags('audit')
@ApiBearerAuth()
@Controller('audit-logs')
export class AuditController {
  constructor(private readonly auditService: AuditService) { }

  @Get()
  @ApiOperation({ summary: 'Get audit logs with filtering and pagination' })
  @ApiHeader({ name: 'x-tenant-id', required: true })
  @ApiQuery({ name: 'actorId', required: false, description: 'Filter by actor ID' })
  @ApiQuery({ name: 'action', required: false, description: 'Filter by action' })
  @ApiQuery({ name: 'entityType', required: false, description: 'Filter by entity type' })
  @ApiQuery({ name: 'entityId', required: false, description: 'Filter by entity ID' })
  @ApiQuery({ name: 'from', required: false, description: 'Filter from date (ISO string)' })
  @ApiQuery({ name: 'to', required: false, description: 'Filter to date (ISO string)' })
  @ApiQuery({ name: 'limit', required: false, description: 'Number of items per page' })
  @ApiQuery({ name: 'offset', required: false, description: 'Number of items to skip' })
  @ApiResponse({ status: 200, description: 'Audit logs retrieved successfully' })
  async getAuditLogs(
    @Query() query: unknown,
    @Headers('x-tenant-id') tenantId: string,
  ): Promise<{ data: AuditLog[]; total: number; limit: number; offset: number; hasMore: boolean }> {
    const paginationQuery = ValidationHelper.validateQuery(PaginationQuerySchema, query);

    // Extract filters from query
    const filters: {
      actorId?: string;
      action?: string;
      entityType?: string;
      entityId?: string;
      from?: Date;
      to?: Date;
    } = {};

    if (typeof query === 'object' && query !== null) {
      const queryObj = query as any;
      if (queryObj.actorId) filters.actorId = queryObj.actorId;
      if (queryObj.action) filters.action = queryObj.action;
      if (queryObj.entityType) filters.entityType = queryObj.entityType;
      if (queryObj.entityId) filters.entityId = queryObj.entityId;
      if (queryObj.from) filters.from = new Date(queryObj.from);
      if (queryObj.to) filters.to = new Date(queryObj.to);
    }

    const result = await this.auditService.getAuditLogs(
      tenantId,
      filters,
      {
        limit: paginationQuery.limit ?? 20,
        offset: paginationQuery.offset ?? 0,
      },
    );

    return {
      data: result.data,
      total: result.total,
      limit: paginationQuery.limit,
      offset: paginationQuery.offset,
      hasMore: paginationQuery.offset + paginationQuery.limit < result.total,
    };
  }
}