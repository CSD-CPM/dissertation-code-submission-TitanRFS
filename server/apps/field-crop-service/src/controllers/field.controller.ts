import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
  Request,
  ParseUUIDPipe,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery, ApiParam } from '@nestjs/swagger';
import { FieldService } from '../services/field.service';
import { ZodValidationPipe } from '../utils/validation';
import { AuthenticatedRequest } from '../middleware/user-context.middleware';
import {
  CreateFieldRequestSchema,
  UpdateFieldRequestSchema,
  FieldQuerySchema,
  CreateFieldRequest,
  UpdateFieldRequest,
  FieldQuery,
  Field as FieldResponse,
} from '../schemas/field-crop.schemas';
import {
  PaginationQuerySchema,
  BoundingBoxSchema,
  CoordinateSchema,
  PaginationQuery,
  BoundingBox,
  Coordinate,
  AreaResponse,
  CentroidResponse,
  PaginatedResponse,
} from '../schemas/common.schemas';

@ApiTags('Fields')
@ApiBearerAuth()
@Controller('fields')
export class FieldController {
  constructor(private readonly fieldService: FieldService) { }

  @Post()
  @ApiOperation({ summary: 'Create a new field with geospatial validation' })
  @ApiResponse({ status: 201, description: 'Field created successfully' })
  @ApiResponse({ status: 400, description: 'Invalid polygon geometry or validation error' })
  @ApiResponse({ status: 409, description: 'Field with this name already exists' })
  async createField(
    @Body(new ZodValidationPipe(CreateFieldRequestSchema)) createFieldDto: CreateFieldRequest,
    @Request() req: AuthenticatedRequest,
  ): Promise<FieldResponse> {
    return this.fieldService.createField(createFieldDto, req.user.tenantId);
  }

  @Get()
  @ApiOperation({ summary: 'Get paginated list of fields with spatial filtering' })
  @ApiQuery({ name: 'limit', required: false, description: 'Number of items per page (1-100)' })
  @ApiQuery({ name: 'offset', required: false, description: 'Number of items to skip' })
  @ApiQuery({ name: 'bbox', required: false, description: 'Bounding box filter: minLon,minLat,maxLon,maxLat' })
  @ApiQuery({ name: 'name', required: false, description: 'Filter by field name (partial match)' })
  @ApiQuery({ name: 'soilType', required: false, description: 'Filter by soil type' })
  @ApiResponse({ status: 200, description: 'Fields retrieved successfully' })
  async getFields(
    @Query(new ZodValidationPipe(PaginationQuerySchema)) pagination: PaginationQuery,
    @Query(new ZodValidationPipe(FieldQuerySchema)) filters: FieldQuery,
    @Request() req: any,
  ): Promise<PaginatedResponse<FieldResponse>> {
    return this.fieldService.findFields(pagination, req.user.tenantId, filters);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get field by ID with geospatial data' })
  @ApiParam({ name: 'id', description: 'Field ID' })
  @ApiResponse({ status: 200, description: 'Field retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Field not found' })
  async getFieldById(
    @Param('id', ParseUUIDPipe) id: string,
    @Request() req: any,
  ): Promise<FieldResponse> {
    const field = await this.fieldService.findById(id, req.user.tenantId);
    if (!field) {
      throw new Error('Field not found');
    }
    return field;
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update field with geospatial validation' })
  @ApiParam({ name: 'id', description: 'Field ID' })
  @ApiResponse({ status: 200, description: 'Field updated successfully' })
  @ApiResponse({ status: 400, description: 'Invalid polygon geometry or validation error' })
  @ApiResponse({ status: 404, description: 'Field not found' })
  async updateField(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(UpdateFieldRequestSchema)) updateFieldDto: UpdateFieldRequest,
    @Request() req: any,
  ): Promise<FieldResponse> {
    return this.fieldService.updateField(id, updateFieldDto, req.user.tenantId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete field (checks for active crop schedules)' })
  @ApiParam({ name: 'id', description: 'Field ID' })
  @ApiResponse({ status: 204, description: 'Field deleted successfully' })
  @ApiResponse({ status: 400, description: 'Cannot delete field with active crop schedules' })
  @ApiResponse({ status: 404, description: 'Field not found' })
  async deleteField(
    @Param('id', ParseUUIDPipe) id: string,
    @Request() req: any,
  ): Promise<void> {
    return this.fieldService.deleteField(id, req.user.tenantId);
  }

  @Get(':id/area')
  @ApiOperation({ summary: 'Calculate field area in hectares using PostGIS' })
  @ApiParam({ name: 'id', description: 'Field ID' })
  @ApiResponse({ status: 200, description: 'Field area calculated successfully' })
  @ApiResponse({ status: 404, description: 'Field not found' })
  async getFieldArea(
    @Param('id', ParseUUIDPipe) id: string,
    @Request() req: any,
  ): Promise<AreaResponse> {
    return this.fieldService.calculateFieldArea(id, req.user.tenantId);
  }

  @Get(':id/centroid')
  @ApiOperation({ summary: 'Calculate field centroid using PostGIS' })
  @ApiParam({ name: 'id', description: 'Field ID' })
  @ApiResponse({ status: 200, description: 'Field centroid calculated successfully' })
  @ApiResponse({ status: 404, description: 'Field not found' })
  async getFieldCentroid(
    @Param('id', ParseUUIDPipe) id: string,
    @Request() req: any,
  ): Promise<CentroidResponse> {
    return this.fieldService.calculateFieldCentroid(id, req.user.tenantId);
  }

  @Post('associate-weather/bulk')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Automatically associate all fields with weather tracking' })
  @ApiResponse({ status: 200, description: 'Fields associated with weather tracking successfully' })
  @ApiResponse({ status: 400, description: 'Missing authentication' })
  @ApiResponse({ status: 500, description: 'Failed to associate fields with weather' })
  async bulkAssociateFieldsWithWeather(
    @Request() req: any,
  ): Promise<any> {
    if (!req.user || !req.user.tenantId) {
      throw new BadRequestException('Missing authentication context. Please ensure you are logged in.');
    }
    return this.fieldService.bulkAssociateWithWeather(req.user.tenantId);
  }

  @Post('search/bbox')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Find fields within a bounding box using spatial query' })
  @ApiResponse({ status: 200, description: 'Fields within bounding box retrieved successfully' })
  @ApiResponse({ status: 400, description: 'Invalid bounding box parameters' })
  async findFieldsInBoundingBox(
    @Body(new ZodValidationPipe(BoundingBoxSchema)) bbox: BoundingBox,
    @Request() req: any,
  ): Promise<FieldResponse[]> {
    return this.fieldService.findFieldsInBoundingBox(bbox, req.user.tenantId);
  }

  @Post('search/point')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Find field containing a specific point' })
  @ApiResponse({ status: 200, description: 'Field containing point found (or null if none)' })
  @ApiResponse({ status: 400, description: 'Invalid coordinate parameters' })
  async findFieldContainingPoint(
    @Body(new ZodValidationPipe(CoordinateSchema)) coordinate: Coordinate,
    @Request() req: any,
  ): Promise<FieldResponse | null> {
    return this.fieldService.findFieldContainingPoint(coordinate, req.user.tenantId);
  }

  @Get('search/bbox')
  @ApiOperation({ summary: 'Find fields within a bounding box (GET version)' })
  @ApiQuery({ name: 'minLon', required: true, description: 'Minimum longitude' })
  @ApiQuery({ name: 'minLat', required: true, description: 'Minimum latitude' })
  @ApiQuery({ name: 'maxLon', required: true, description: 'Maximum longitude' })
  @ApiQuery({ name: 'maxLat', required: true, description: 'Maximum latitude' })
  @ApiResponse({ status: 200, description: 'Fields within bounding box retrieved successfully' })
  @ApiResponse({ status: 400, description: 'Invalid bounding box parameters' })
  async findFieldsInBoundingBoxGet(
    @Query(new ZodValidationPipe(BoundingBoxSchema)) bbox: BoundingBox,
    @Request() req: any,
  ): Promise<FieldResponse[]> {
    return this.fieldService.findFieldsInBoundingBox(bbox, req.user.tenantId);
  }

  @Get('search/point')
  @ApiOperation({ summary: 'Find field containing a specific point (GET version)' })
  @ApiQuery({ name: 'lat', required: true, description: 'Latitude' })
  @ApiQuery({ name: 'lon', required: true, description: 'Longitude' })
  @ApiResponse({ status: 200, description: 'Field containing point found (or null if none)' })
  @ApiResponse({ status: 400, description: 'Invalid coordinate parameters' })
  async findFieldContainingPointGet(
    @Query(new ZodValidationPipe(CoordinateSchema)) coordinate: Coordinate,
    @Request() req: any,
  ): Promise<FieldResponse | null> {
    return this.fieldService.findFieldContainingPoint(coordinate, req.user.tenantId);
  }
}