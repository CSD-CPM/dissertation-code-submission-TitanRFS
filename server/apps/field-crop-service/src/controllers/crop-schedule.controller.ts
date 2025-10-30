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
import { CropScheduleService } from '../services/crop-schedule.service';
import { ZodValidationPipe } from '../utils/validation';
import {
    CreateCropScheduleRequestSchema,
    UpdateCropScheduleRequestSchema,
    CropScheduleQuerySchema,
    CreateCropScheduleRequest,
    UpdateCropScheduleRequest,
    CropScheduleQuery,
    CropSchedule as CropScheduleResponse,
} from '../schemas/field-crop.schemas';
import {
    PaginationQuerySchema,
    PaginationQuery,
    PaginatedResponse,
} from '../schemas/common.schemas';

@ApiTags('Crop Schedules')
@ApiBearerAuth()
@Controller('crop-schedules')
export class CropScheduleController {
    constructor(private readonly cropScheduleService: CropScheduleService) { }

    @Post()
    @ApiOperation({ summary: 'Create a new crop schedule' })
    @ApiResponse({ status: 201, description: 'Crop schedule created successfully' })
    @ApiResponse({ status: 400, description: 'Invalid input data or overlapping schedule' })
    @ApiResponse({ status: 404, description: 'Field, crop, or variety not found' })
    async createCropSchedule(
        @Body(new ZodValidationPipe(CreateCropScheduleRequestSchema)) createScheduleDto: CreateCropScheduleRequest,
        @Request() req: any,
    ): Promise<CropScheduleResponse> {
        return this.cropScheduleService.createCropSchedule(createScheduleDto, req.user.tenantId);
    }

    @Get()
    @ApiOperation({ summary: 'Get paginated list of crop schedules with filtering' })
    @ApiQuery({ name: 'limit', required: false, description: 'Number of items per page (1-100)' })
    @ApiQuery({ name: 'offset', required: false, description: 'Number of items to skip' })
    @ApiQuery({ name: 'fieldId', required: false, description: 'Filter by field ID' })
    @ApiQuery({ name: 'cropId', required: false, description: 'Filter by crop ID' })
    @ApiQuery({ name: 'season', required: false, description: 'Filter by season' })
    @ApiQuery({ name: 'status', required: false, description: 'Filter by status' })
    @ApiResponse({ status: 200, description: 'Crop schedules retrieved successfully' })
    async getCropSchedules(
        @Query(new ZodValidationPipe(PaginationQuerySchema)) pagination: PaginationQuery,
        @Request() req: any,
        @Query(new ZodValidationPipe(CropScheduleQuerySchema)) filters?: CropScheduleQuery,
    ): Promise<PaginatedResponse<CropScheduleResponse>> {
        return this.cropScheduleService.findCropSchedules(pagination, req.user.tenantId, filters);
    }

    @Get('active')
    @ApiOperation({ summary: 'Get active crop schedules (planted or growing)' })
    @ApiResponse({ status: 200, description: 'Active crop schedules retrieved successfully' })
    async getActiveCropSchedules(@Request() req: any): Promise<CropScheduleResponse[]> {
        return this.cropScheduleService.findActiveSchedules(req.user.tenantId);
    }

    @Get('field/:fieldId')
    @ApiOperation({ summary: 'Get crop schedules by field ID' })
    @ApiParam({ name: 'fieldId', description: 'Field ID' })
    @ApiResponse({ status: 200, description: 'Field crop schedules retrieved successfully' })
    async getCropSchedulesByField(
        @Param('fieldId', ParseUUIDPipe) fieldId: string,
        @Request() req: any,
    ): Promise<CropScheduleResponse[]> {
        return this.cropScheduleService.findByFieldId(fieldId, req.user.tenantId);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Get crop schedule by ID' })
    @ApiParam({ name: 'id', description: 'Crop schedule ID' })
    @ApiResponse({ status: 200, description: 'Crop schedule retrieved successfully' })
    @ApiResponse({ status: 404, description: 'Crop schedule not found' })
    async getCropScheduleById(
        @Param('id', ParseUUIDPipe) id: string,
        @Request() req: any,
    ): Promise<CropScheduleResponse> {
        const schedule = await this.cropScheduleService.findById(id, req.user.tenantId);
        if (!schedule) {
            throw new Error('Crop schedule not found');
        }
        return schedule;
    }

    @Patch(':id')
    @ApiOperation({ summary: 'Update crop schedule' })
    @ApiParam({ name: 'id', description: 'Crop schedule ID' })
    @ApiResponse({ status: 200, description: 'Crop schedule updated successfully' })
    @ApiResponse({ status: 400, description: 'Invalid input data or status transition' })
    @ApiResponse({ status: 404, description: 'Crop schedule not found' })
    async updateCropSchedule(
        @Param('id', ParseUUIDPipe) id: string,
        @Body(new ZodValidationPipe(UpdateCropScheduleRequestSchema)) updateScheduleDto: UpdateCropScheduleRequest,
        @Request() req: any,
    ): Promise<CropScheduleResponse> {
        return this.cropScheduleService.updateCropSchedule(id, updateScheduleDto, req.user.tenantId);
    }

    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({ summary: 'Delete crop schedule' })
    @ApiParam({ name: 'id', description: 'Crop schedule ID' })
    @ApiResponse({ status: 204, description: 'Crop schedule deleted successfully' })
    @ApiResponse({ status: 400, description: 'Cannot delete schedule that is currently growing' })
    @ApiResponse({ status: 404, description: 'Crop schedule not found' })
    async deleteCropSchedule(
        @Param('id', ParseUUIDPipe) id: string,
        @Request() req: any,
    ): Promise<void> {
        return this.cropScheduleService.deleteCropSchedule(id, req.user.tenantId);
    }
}