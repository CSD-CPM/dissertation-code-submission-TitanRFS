import { Controller, Get, Post, Put, Delete, Body, Param, Query, Headers } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { CategoryService } from '../services/category.service';
import { ValidationHelper } from '../utils/validation';
import {
    CreateCategoryRequestSchema,
    UpdateCategoryRequestSchema,
    CategoryQuerySchema,
    PaginatedResponse
} from '../schemas/financial.schemas';
import { PaginationQuerySchema } from '../schemas/common.schemas';
import { Category } from '../entities/category.entity';

@ApiTags('categories')
@ApiBearerAuth()
@Controller('categories')
export class CategoryController {
    constructor(private readonly categoryService: CategoryService) { }

    @Post()
    @ApiOperation({ summary: 'Create a new category' })
    @ApiResponse({ status: 201, description: 'Category created successfully' })
    @ApiResponse({ status: 400, description: 'Invalid input data' })
    async createCategory(
        @Body() body: unknown,
        @Headers('x-tenant-id') tenantId: string,
    ): Promise<Category> {
        const createCategoryDto = ValidationHelper.validateBody(CreateCategoryRequestSchema, body);
        return this.categoryService.createCategory(createCategoryDto, tenantId);
    }

    @Get()
    @ApiOperation({ summary: 'Get all categories' })
    @ApiQuery({ name: 'type', required: false, description: 'Filter by category type' })
    @ApiQuery({ name: 'parentCategoryId', required: false, description: 'Filter by parent category' })
    @ApiQuery({ name: 'isActive', required: false, description: 'Filter by active status' })
    @ApiQuery({ name: 'limit', required: false, description: 'Number of items per page' })
    @ApiQuery({ name: 'offset', required: false, description: 'Number of items to skip' })
    @ApiResponse({ status: 200, description: 'Categories retrieved successfully' })
    async findAllCategories(
        @Query() query: unknown,
        @Headers('x-tenant-id') tenantId: string,
    ): Promise<PaginatedResponse<Category>> {
        const categoryQuery = ValidationHelper.validateQuery(CategoryQuerySchema, query);
        const paginationQuery = ValidationHelper.validateQuery(PaginationQuerySchema, query);

        return this.categoryService.findAllCategories(tenantId, categoryQuery, paginationQuery);
    }

    @Get('by-type/:type')
    @ApiOperation({ summary: 'Get categories by type' })
    @ApiParam({ name: 'type', description: 'Category type (INCOME or EXPENSE)' })
    @ApiResponse({ status: 200, description: 'Categories retrieved successfully' })
    async getCategoriesByType(
        @Param('type') type: 'INCOME' | 'EXPENSE',
        @Headers('x-tenant-id') tenantId: string,
    ): Promise<Category[]> {
        return this.categoryService.getCategoriesByType(type, tenantId);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Get category by ID' })
    @ApiParam({ name: 'id', description: 'Category ID' })
    @ApiResponse({ status: 200, description: 'Category retrieved successfully' })
    @ApiResponse({ status: 404, description: 'Category not found' })
    async findCategoryById(
        @Param('id') id: string,
        @Headers('x-tenant-id') tenantId: string,
    ): Promise<Category> {
        return this.categoryService.findCategoryById(id, tenantId);
    }

    @Put(':id')
    @ApiOperation({ summary: 'Update category' })
    @ApiParam({ name: 'id', description: 'Category ID' })
    @ApiResponse({ status: 200, description: 'Category updated successfully' })
    @ApiResponse({ status: 404, description: 'Category not found' })
    @ApiResponse({ status: 400, description: 'Invalid input data' })
    async updateCategory(
        @Param('id') id: string,
        @Body() body: unknown,
        @Headers('x-tenant-id') tenantId: string,
    ): Promise<Category> {
        const updateCategoryDto = ValidationHelper.validateBody(UpdateCategoryRequestSchema, body);
        return this.categoryService.updateCategory(id, updateCategoryDto, tenantId);
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Delete category' })
    @ApiParam({ name: 'id', description: 'Category ID' })
    @ApiResponse({ status: 204, description: 'Category deleted successfully' })
    @ApiResponse({ status: 404, description: 'Category not found' })
    @ApiResponse({ status: 400, description: 'Cannot delete category with transactions or child categories' })
    async deleteCategory(
        @Param('id') id: string,
        @Headers('x-tenant-id') tenantId: string,
    ): Promise<void> {
        await this.categoryService.deleteCategory(id, tenantId);
    }
}