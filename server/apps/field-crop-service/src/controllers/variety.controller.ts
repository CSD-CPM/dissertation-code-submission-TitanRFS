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
import { VarietyService } from '../services/variety.service';
import { ZodValidationPipe } from '../utils/validation';
import {
    CreateVarietyRequestSchema,
    UpdateVarietyRequestSchema,
    CreateVarietyRequest,
    UpdateVarietyRequest,
    Variety as VarietyResponse,
} from '../schemas/field-crop.schemas';
import {
    PaginationQuerySchema,
    PaginationQuery,
    PaginatedResponse,
} from '../schemas/common.schemas';

@ApiTags('Varieties')
@ApiBearerAuth()
@Controller('varieties')
export class VarietyController {
    constructor(private readonly varietyService: VarietyService) { }

    @Post()
    @ApiOperation({ summary: 'Create a new variety' })
    @ApiResponse({ status: 201, description: 'Variety created successfully' })
    @ApiResponse({ status: 400, description: 'Invalid input data' })
    @ApiResponse({ status: 404, description: 'Crop not found' })
    @ApiResponse({ status: 409, description: 'Variety with this name already exists for this crop' })
    async createVariety(
        @Body(new ZodValidationPipe(CreateVarietyRequestSchema)) createVarietyDto: CreateVarietyRequest,
        @Request() req: any,
    ): Promise<VarietyResponse> {
        return this.varietyService.createVariety(createVarietyDto, req.user.tenantId);
    }

    @Get('crop/:cropId')
    @ApiOperation({ summary: 'Get varieties by crop ID' })
    @ApiParam({ name: 'cropId', description: 'Crop ID' })
    @ApiQuery({ name: 'limit', required: false, description: 'Number of items per page (1-100)' })
    @ApiQuery({ name: 'offset', required: false, description: 'Number of items to skip' })
    @ApiResponse({ status: 200, description: 'Varieties retrieved successfully' })
    @ApiResponse({ status: 404, description: 'Crop not found' })
    async getVarietiesByCrop(
        @Param('cropId', ParseUUIDPipe) cropId: string,
        @Request() req: any,
        @Query(new ZodValidationPipe(PaginationQuerySchema)) pagination?: PaginationQuery,
    ): Promise<PaginatedResponse<VarietyResponse> | VarietyResponse[]> {
        return this.varietyService.findByCropId(cropId, req.user.tenantId, pagination);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Get variety by ID' })
    @ApiParam({ name: 'id', description: 'Variety ID' })
    @ApiResponse({ status: 200, description: 'Variety retrieved successfully' })
    @ApiResponse({ status: 404, description: 'Variety not found' })
    async getVarietyById(
        @Param('id', ParseUUIDPipe) id: string,
        @Request() req: any,
    ): Promise<VarietyResponse> {
        const variety = await this.varietyService.findById(id, req.user.tenantId);
        if (!variety) {
            throw new Error('Variety not found');
        }
        return variety;
    }

    @Patch(':id')
    @ApiOperation({ summary: 'Update variety' })
    @ApiParam({ name: 'id', description: 'Variety ID' })
    @ApiResponse({ status: 200, description: 'Variety updated successfully' })
    @ApiResponse({ status: 400, description: 'Invalid input data' })
    @ApiResponse({ status: 404, description: 'Variety not found' })
    @ApiResponse({ status: 409, description: 'Variety with this name already exists for this crop' })
    async updateVariety(
        @Param('id', ParseUUIDPipe) id: string,
        @Body(new ZodValidationPipe(UpdateVarietyRequestSchema)) updateVarietyDto: UpdateVarietyRequest,
        @Request() req: any,
    ): Promise<VarietyResponse> {
        return this.varietyService.updateVariety(id, updateVarietyDto, req.user.tenantId);
    }

    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({ summary: 'Delete variety' })
    @ApiParam({ name: 'id', description: 'Variety ID' })
    @ApiResponse({ status: 204, description: 'Variety deleted successfully' })
    @ApiResponse({ status: 400, description: 'Cannot delete variety with active schedules' })
    @ApiResponse({ status: 404, description: 'Variety not found' })
    async deleteVariety(
        @Param('id', ParseUUIDPipe) id: string,
        @Request() req: any,
    ): Promise<void> {
        return this.varietyService.deleteVariety(id, req.user.tenantId);
    }
}