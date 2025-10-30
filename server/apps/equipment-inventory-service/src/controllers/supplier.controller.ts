import {
    Controller,
    Get,
    Post,
    Body,
    Patch,
    Param,
    Delete,
    Query,
    UsePipes,
    ParseUUIDPipe,
    HttpCode,
    HttpStatus,
    ParseIntPipe,
} from '@nestjs/common';
import {
    ApiTags,
    ApiOperation,
    ApiResponse,
    ApiQuery,
    ApiParam,
    ApiBearerAuth,
    ApiBody,
} from '@nestjs/swagger';
import { ZodValidationPipe } from '../pipes/zod-validation.pipe';
import { SupplierService } from '../services/supplier.service';
import { Supplier, SupplierStatus } from '../entities/supplier.entity';
import {
    CreateSupplierSchema,
    UpdateSupplierSchema,
    CreateSupplierDto,
    UpdateSupplierDto,
} from '../schemas/supplier.schema';

@ApiTags('suppliers')
@ApiBearerAuth()
@Controller('suppliers')
export class SupplierController {
    constructor(private readonly supplierService: SupplierService) {}

    @Post()
    @ApiOperation({ summary: 'Create a new supplier' })
    @ApiResponse({ status: 201, description: 'Supplier created successfully', type: Supplier })
    @ApiResponse({ status: 400, description: 'Invalid supplier data' })
    @UsePipes(new ZodValidationPipe(CreateSupplierSchema))
    create(@Body() createSupplierDto: CreateSupplierDto): Promise<Supplier> {
        return this.supplierService.create(createSupplierDto);
    }

    @Get()
    @ApiOperation({ summary: 'Get all suppliers with pagination and filtering' })
    @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (default: 1)' })
    @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page (default: 10)' })
    @ApiQuery({ name: 'category', required: false, type: String, description: 'Filter by category' })
    @ApiQuery({ name: 'status', required: false, enum: SupplierStatus, description: 'Filter by status' })
    @ApiResponse({ status: 200, description: 'Suppliers retrieved successfully' })
    findAll(
        @Query('page', new ParseIntPipe({ optional: true })) page: number = 1,
        @Query('limit', new ParseIntPipe({ optional: true })) limit: number = 10,
        @Query('category') category?: string,
        @Query('status') status?: SupplierStatus,
    ) {
        return this.supplierService.findAll(page || 1, limit || 10, category, status);
    }

    @Get('active')
    @ApiOperation({ summary: 'Get all active suppliers' })
    @ApiResponse({ status: 200, description: 'Active suppliers retrieved successfully', type: [Supplier] })
    findActive(): Promise<Supplier[]> {
        return this.supplierService.findActive();
    }

    @Get('category/:category')
    @ApiOperation({ summary: 'Get suppliers by category' })
    @ApiParam({ name: 'category', description: 'Supplier category' })
    @ApiResponse({ status: 200, description: 'Suppliers retrieved successfully', type: [Supplier] })
    findByCategory(@Param('category') category: string): Promise<Supplier[]> {
        return this.supplierService.findByCategory(category);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Get supplier by ID' })
    @ApiParam({ name: 'id', description: 'Supplier UUID' })
    @ApiResponse({ status: 200, description: 'Supplier retrieved successfully', type: Supplier })
    @ApiResponse({ status: 404, description: 'Supplier not found' })
    findOne(@Param('id', ParseUUIDPipe) id: string): Promise<Supplier> {
        return this.supplierService.findOne(id);
    }

    @Patch(':id')
    @ApiOperation({ summary: 'Update supplier by ID' })
    @ApiParam({ name: 'id', description: 'Supplier UUID' })
    @ApiResponse({ status: 200, description: 'Supplier updated successfully', type: Supplier })
    @ApiResponse({ status: 404, description: 'Supplier not found' })
    @ApiResponse({ status: 400, description: 'Invalid supplier data' })
    @UsePipes(new ZodValidationPipe(UpdateSupplierSchema))
    update(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() updateSupplierDto: UpdateSupplierDto,
    ): Promise<Supplier> {
        return this.supplierService.update(id, updateSupplierDto);
    }

    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({ summary: 'Delete supplier by ID' })
    @ApiParam({ name: 'id', description: 'Supplier UUID' })
    @ApiResponse({ status: 204, description: 'Supplier deleted successfully' })
    @ApiResponse({ status: 404, description: 'Supplier not found' })
    remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
        return this.supplierService.remove(id);
    }
}
