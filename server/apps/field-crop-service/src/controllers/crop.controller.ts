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
import { CropService } from '../services/crop.service';
import { ZodValidationPipe } from '../utils/validation';
import {
    CreateCropRequestSchema,
    UpdateCropRequestSchema,
    CreateCropRequest,
    UpdateCropRequest,
    Crop as CropResponse,
} from '../schemas/field-crop.schemas';
import {
    PaginationQuerySchema,
    PaginationQuery,
    PaginatedResponse,
} from '../schemas/common.schemas';

@ApiTags('Crops')
@ApiBearerAuth()
@Controller('crops')
export class CropController {
    constructor(private readonly cropService: CropService) { }

    @Post()
    @ApiOperation({ summary: 'Create a new crop' })
    @ApiResponse({ status: 201, description: 'Crop created successfully' })
    @ApiResponse({ status: 400, description: 'Invalid input data' })
    @ApiResponse({ status: 409, description: 'Crop with this name already exists' })
    async createCrop(
        @Body(new ZodValidationPipe(CreateCropRequestSchema)) createCropDto: CreateCropRequest,
        @Request() req: any,
    ): Promise<CropResponse> {
        return this.cropService.createCrop(createCropDto, req.user.tenantId);
    }

    @Get()
    @ApiOperation({ summary: 'Get paginated list of crops' })
    @ApiQuery({ name: 'limit', required: false, description: 'Number of items per page (1-100)' })
    @ApiQuery({ name: 'offset', required: false, description: 'Number of items to skip' })
    @ApiQuery({ name: 'category', required: false, description: 'Filter by crop category' })
    @ApiResponse({ status: 200, description: 'Crops retrieved successfully' })
    async getCrops(
        @Query(new ZodValidationPipe(PaginationQuerySchema)) pagination: PaginationQuery,
        @Request() req: any,
        @Query('category') category?: string,
    ): Promise<PaginatedResponse<CropResponse>> {
        return this.cropService.findCrops(pagination, req.user.tenantId, category);
    }

    @Get('categories')
    @ApiOperation({ summary: 'Get all crop categories' })
    @ApiResponse({ status: 200, description: 'Categories retrieved successfully' })
    async getCategories(@Request() req: any): Promise<string[]> {
        return this.cropService.getCategories(req.user.tenantId);
    }

    @Get('category/:category')
    @ApiOperation({ summary: 'Get crops by category' })
    @ApiParam({ name: 'category', description: 'Crop category' })
    @ApiResponse({ status: 200, description: 'Crops retrieved successfully' })
    async getCropsByCategory(
        @Param('category') category: string,
        @Request() req: any,
    ): Promise<CropResponse[]> {
        return this.cropService.findByCategory(category, req.user.tenantId);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Get crop by ID' })
    @ApiParam({ name: 'id', description: 'Crop ID' })
    @ApiResponse({ status: 200, description: 'Crop retrieved successfully' })
    @ApiResponse({ status: 404, description: 'Crop not found' })
    async getCropById(
        @Param('id', ParseUUIDPipe) id: string,
        @Request() req: any,
    ): Promise<CropResponse> {
        const crop = await this.cropService.findById(id, req.user.tenantId);
        if (!crop) {
            throw new Error('Crop not found');
        }
        return crop;
    }

    @Patch(':id')
    @ApiOperation({ summary: 'Update crop' })
    @ApiParam({ name: 'id', description: 'Crop ID' })
    @ApiResponse({ status: 200, description: 'Crop updated successfully' })
    @ApiResponse({ status: 400, description: 'Invalid input data' })
    @ApiResponse({ status: 404, description: 'Crop not found' })
    @ApiResponse({ status: 409, description: 'Crop with this name already exists' })
    async updateCrop(
        @Param('id', ParseUUIDPipe) id: string,
        @Body(new ZodValidationPipe(UpdateCropRequestSchema)) updateCropDto: UpdateCropRequest,
        @Request() req: any,
    ): Promise<CropResponse> {
        return this.cropService.updateCrop(id, updateCropDto, req.user.tenantId);
    }

    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({ summary: 'Delete crop' })
    @ApiParam({ name: 'id', description: 'Crop ID' })
    @ApiResponse({ status: 204, description: 'Crop deleted successfully' })
    @ApiResponse({ status: 400, description: 'Cannot delete crop with active schedules' })
    @ApiResponse({ status: 404, description: 'Crop not found' })
    async deleteCrop(
        @Param('id', ParseUUIDPipe) id: string,
        @Request() req: any,
    ): Promise<void> {
        return this.cropService.deleteCrop(id, req.user.tenantId);
    }
}