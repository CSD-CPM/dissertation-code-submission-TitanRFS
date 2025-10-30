import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category, CategoryType } from '../entities/category.entity';
import { CreateCategoryRequest, UpdateCategoryRequest, CategoryQuery, PaginatedResponse } from '../schemas/financial.schemas';
import { PaginationQuery } from '../schemas/common.schemas';

@Injectable()
export class CategoryService {
    constructor(
        @InjectRepository(Category)
        private readonly categoryRepository: Repository<Category>,
    ) { }

    async createCategory(
        createCategoryDto: CreateCategoryRequest,
        tenantId: string,
    ): Promise<Category> {
        // Validate parent category if provided
        if (createCategoryDto.parentCategoryId) {
            const parentCategory = await this.categoryRepository.findOne({
                where: { id: createCategoryDto.parentCategoryId, tenantId },
            });

            if (!parentCategory) {
                throw new BadRequestException('Parent category not found');
            }

            // Ensure parent and child have the same type
            if (parentCategory.type !== createCategoryDto.type) {
                throw new BadRequestException('Parent and child categories must have the same type');
            }
        }

        const category = new Category();
        Object.assign(category, createCategoryDto);
        category.tenantId = tenantId;

        return await this.categoryRepository.save(category) as unknown as Category;
    }

    async findAllCategories(
        tenantId: string,
        query: CategoryQuery,
        pagination: PaginationQuery,
    ): Promise<PaginatedResponse<Category>> {
        const queryBuilder = this.categoryRepository
            .createQueryBuilder('category')
            .where('category.tenantId = :tenantId', { tenantId });

        // Apply filters
        if (query.type) {
            queryBuilder.andWhere('category.type = :type', { type: query.type });
        }

        if (query.parentCategoryId) {
            queryBuilder.andWhere('category.parentCategoryId = :parentCategoryId', {
                parentCategoryId: query.parentCategoryId
            });
        }

        if (query.isActive !== undefined) {
            queryBuilder.andWhere('category.isActive = :isActive', { isActive: query.isActive });
        }

        // Get total count
        const total = await queryBuilder.getCount();

        // Get paginated results
        const data = await queryBuilder
            .orderBy('category.name', 'ASC')
            .skip(pagination.offset)
            .take(pagination.limit)
            .getMany();

        return {
            data,
            total,
            limit: pagination.limit,
            offset: pagination.offset,
            hasMore: pagination.offset + pagination.limit < total,
        };
    }

    async findCategoryById(id: string, tenantId: string): Promise<Category> {
        const category = await this.categoryRepository.findOne({
            where: { id, tenantId },
            relations: ['transactions'],
        });

        if (!category) {
            throw new NotFoundException(`Category with ID ${id} not found`);
        }

        return category;
    }

    async updateCategory(
        id: string,
        updateCategoryDto: UpdateCategoryRequest,
        tenantId: string,
    ): Promise<Category> {
        const category = await this.findCategoryById(id, tenantId);

        // Validate parent category if being updated
        if (updateCategoryDto.parentCategoryId) {
            const parentCategory = await this.categoryRepository.findOne({
                where: { id: updateCategoryDto.parentCategoryId, tenantId },
            });

            if (!parentCategory) {
                throw new BadRequestException('Parent category not found');
            }

            // Prevent circular references
            if (parentCategory.id === category.id) {
                throw new BadRequestException('Category cannot be its own parent');
            }

            // Ensure parent and child have the same type
            if (parentCategory.type !== category.type) {
                throw new BadRequestException('Parent and child categories must have the same type');
            }
        }

        Object.assign(category, updateCategoryDto);

        return this.categoryRepository.save(category);
    }

    async deleteCategory(id: string, tenantId: string): Promise<void> {
        const category = await this.findCategoryById(id, tenantId);

        // Check if category has transactions
        const transactionCount = await this.categoryRepository
            .createQueryBuilder('category')
            .leftJoin('category.transactions', 'transaction')
            .where('category.id = :id', { id })
            .getCount();

        if (transactionCount > 0) {
            throw new BadRequestException('Cannot delete category with existing transactions');
        }

        // Check if category has child categories
        const childCount = await this.categoryRepository.count({
            where: { parentCategoryId: id, tenantId },
        });

        if (childCount > 0) {
            throw new BadRequestException('Cannot delete category with child categories');
        }

        await this.categoryRepository.remove(category);
    }

    async getCategoriesByType(
        type: 'INCOME' | 'EXPENSE',
        tenantId: string,
    ): Promise<Category[]> {
        return this.categoryRepository.find({
            where: { type: type as CategoryType, tenantId, isActive: true },
            order: { name: 'ASC' },
        });
    }
}