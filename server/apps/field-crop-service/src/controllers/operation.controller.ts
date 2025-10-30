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
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery, ApiParam } from '@nestjs/swagger';
import { OperationService } from '../services/operation.service';
import { ZodValidationPipe } from '../utils/validation';
import {
    CreateOperationRequestSchema,
    UpdateOperationRequestSchema,
    OperationQuerySchema,
    CreateOperationRequest,
    UpdateOperationRequest,
    OperationQuery,
    Operation as OperationResponse,
} from '../schemas/field-crop.schemas';
import {
    PaginationQuerySchema,
    PaginationQuery,
    PaginatedResponse,
} from '../schemas/common.schemas';

@ApiTags('Operations')
@ApiBearerAuth()
@Controller('operations')
export class OperationController {
    constructor(private readonly operationService: OperationService) { }

    @Post()
    @ApiOperation({ summary: 'Create a new operation' })
    @ApiResponse({ status: 201, description: 'Operation created successfully' })
    @ApiResponse({ status: 400, description: 'Invalid input data or date constraints' })
    @ApiResponse({ status: 404, description: 'Crop schedule not found' })
    async createOperation(
        @Body(new ZodValidationPipe(CreateOperationRequestSchema)) createOperationDto: CreateOperationRequest,
        @Request() req: any,
    ): Promise<OperationResponse> {
        return this.operationService.createOperation(createOperationDto, req.user.tenantId);
    }

    @Get()
    @ApiOperation({ summary: 'Get paginated list of operations with filtering' })
    @ApiQuery({ name: 'limit', required: false, description: 'Number of items per page (1-100)' })
    @ApiQuery({ name: 'offset', required: false, description: 'Number of items to skip' })
    @ApiQuery({ name: 'scheduleId', required: false, description: 'Filter by crop schedule ID' })
    @ApiQuery({ name: 'type', required: false, description: 'Filter by operation type' })
    @ApiQuery({ name: 'from', required: false, description: 'Filter from date (ISO string)' })
    @ApiQuery({ name: 'to', required: false, description: 'Filter to date (ISO string)' })
    @ApiResponse({ status: 200, description: 'Operations retrieved successfully' })
    async getOperations(
        @Query(new ZodValidationPipe(PaginationQuerySchema)) pagination: PaginationQuery,
        @Request() req: any,
        @Query(new ZodValidationPipe(OperationQuerySchema)) filters?: OperationQuery,
    ): Promise<PaginatedResponse<OperationResponse>> {
        return this.operationService.findOperations(pagination, req.user.tenantId, filters);
    }

    @Get('schedule/:scheduleId')
    @ApiOperation({ summary: 'Get operations by crop schedule ID' })
    @ApiParam({ name: 'scheduleId', description: 'Crop schedule ID' })
    @ApiResponse({ status: 200, description: 'Schedule operations retrieved successfully' })
    async getOperationsBySchedule(
        @Param('scheduleId', ParseUUIDPipe) scheduleId: string,
        @Request() req: any,
    ): Promise<OperationResponse[]> {
        return this.operationService.findByScheduleId(scheduleId, req.user.tenantId);
    }

    @Get('type/:type')
    @ApiOperation({ summary: 'Get operations by type' })
    @ApiParam({ name: 'type', description: 'Operation type' })
    @ApiResponse({ status: 200, description: 'Operations by type retrieved successfully' })
    async getOperationsByType(
        @Param('type') type: string,
        @Request() req: any,
    ): Promise<OperationResponse[]> {
        return this.operationService.findByType(type, req.user.tenantId);
    }

    @Get('date-range')
    @ApiOperation({ summary: 'Get operations within date range' })
    @ApiQuery({ name: 'startDate', required: true, description: 'Start date (ISO string)' })
    @ApiQuery({ name: 'endDate', required: true, description: 'End date (ISO string)' })
    @ApiResponse({ status: 200, description: 'Operations in date range retrieved successfully' })
    @ApiResponse({ status: 400, description: 'Invalid date parameters' })
    async getOperationsByDateRange(
        @Query('startDate') startDate: string,
        @Query('endDate') endDate: string,
        @Request() req: any,
    ): Promise<OperationResponse[]> {
        const start = new Date(startDate);
        const end = new Date(endDate);

        if (isNaN(start.getTime()) || isNaN(end.getTime())) {
            throw new Error('Invalid date format');
        }

        if (start >= end) {
            throw new Error('Start date must be before end date');
        }

        return this.operationService.findByDateRange(start, end, req.user.tenantId);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Get operation by ID' })
    @ApiParam({ name: 'id', description: 'Operation ID' })
    @ApiResponse({ status: 200, description: 'Operation retrieved successfully' })
    @ApiResponse({ status: 404, description: 'Operation not found' })
    async getOperationById(
        @Param('id', ParseUUIDPipe) id: string,
        @Request() req: any,
    ): Promise<OperationResponse> {
        const operation = await this.operationService.findById(id, req.user.tenantId);
        if (!operation) {
            throw new Error('Operation not found');
        }
        return operation;
    }

    @Patch(':id')
    @ApiOperation({ summary: 'Update operation' })
    @ApiParam({ name: 'id', description: 'Operation ID' })
    @ApiResponse({ status: 200, description: 'Operation updated successfully' })
    @ApiResponse({ status: 400, description: 'Invalid input data or date constraints' })
    @ApiResponse({ status: 404, description: 'Operation not found' })
    async updateOperation(
        @Param('id', ParseUUIDPipe) id: string,
        @Body(new ZodValidationPipe(UpdateOperationRequestSchema)) updateOperationDto: UpdateOperationRequest,
        @Request() req: any,
    ): Promise<OperationResponse> {
        return this.operationService.updateOperation(id, updateOperationDto, req.user.tenantId);
    }

    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({ summary: 'Delete operation' })
    @ApiParam({ name: 'id', description: 'Operation ID' })
    @ApiResponse({ status: 204, description: 'Operation deleted successfully' })
    @ApiResponse({ status: 404, description: 'Operation not found' })
    async deleteOperation(
        @Param('id', ParseUUIDPipe) id: string,
        @Request() req: any,
    ): Promise<void> {
        return this.operationService.deleteOperation(id, req.user.tenantId);
    }
}