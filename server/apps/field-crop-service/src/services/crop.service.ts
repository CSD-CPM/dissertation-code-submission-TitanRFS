import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Crop } from '../entities/crop.entity';
import { logger } from '../utils/logger';
import {
    CreateCropRequest,
    UpdateCropRequest,
    Crop as CropResponse,
} from '../schemas/field-crop.schemas';
import { PaginationQuery, PaginatedResponse } from '../schemas/common.schemas';

@Injectable()
export class CropService {
    private readonly logger = logger.child({ service: 'CropService' });

    constructor(
        @InjectRepository(Crop)
        private readonly cropRepository: Repository<Crop>,
    ) { }

    /**
     * Create a new crop
     */
    async createCrop(
        createCropDto: CreateCropRequest,
        tenantId: string,
    ): Promise<CropResponse> {
        this.logger.info('Creating new crop', {
            name: createCropDto.name,
            tenantId,
        });

        // Check for duplicate crop names within tenant
        const existingCrop = await this.cropRepository.findOne({
            where: { name: createCropDto.name, tenantId },
        });

        if (existingCrop) {
            throw new ConflictException('Crop with this name already exists');
        }

        // Create crop entity
        const crop = this.cropRepository.create({
            ...createCropDto,
            tenantId,
        });

        const savedCrop = await this.cropRepository.save(crop);

        this.logger.info('Crop created successfully', {
            cropId: savedCrop.id,
            name: savedCrop.name,
            tenantId,
        });

        return this.convertToResponse(savedCrop);
    }

    /**
     * Find crop by ID
     */
    async findById(id: string, tenantId: string): Promise<CropResponse | null> {
        const crop = await this.cropRepository.findOne({
            where: { id, tenantId },
            relations: ['varieties', 'cropSchedules'],
        });

        if (!crop) {
            return null;
        }

        return this.convertToResponse(crop);
    }

    /**
     * Get paginated list of crops
     */
    async findCrops(
        pagination: PaginationQuery,
        tenantId: string,
        category?: string,
    ): Promise<PaginatedResponse<CropResponse>> {
        const { limit, offset } = pagination;

        let queryBuilder = this.cropRepository
            .createQueryBuilder('crop')
            .leftJoinAndSelect('crop.varieties', 'varieties')
            .where('crop.tenantId = :tenantId', { tenantId });

        // Apply category filter
        if (category) {
            queryBuilder.andWhere('crop.category = :category', { category });
        }

        // Get total count
        const total = await queryBuilder.getCount();

        // Get paginated results
        const crops = await queryBuilder
            .orderBy('crop.name', 'ASC')
            .skip(offset)
            .take(limit)
            .getMany();

        const convertedCrops = crops.map(crop => this.convertToResponse(crop));

        return {
            data: convertedCrops,
            total,
            limit,
            offset,
            hasMore: offset + limit < total,
        };
    }

    /**
     * Update crop
     */
    async updateCrop(
        id: string,
        updateCropDto: UpdateCropRequest,
        tenantId: string,
    ): Promise<CropResponse> {
        const crop = await this.cropRepository.findOne({
            where: { id, tenantId },
        });

        if (!crop) {
            throw new NotFoundException('Crop not found');
        }

        // Check for name conflicts if name is being updated
        if (updateCropDto.name && updateCropDto.name !== crop.name) {
            const existingCrop = await this.cropRepository.findOne({
                where: { name: updateCropDto.name, tenantId },
            });

            if (existingCrop) {
                throw new ConflictException('Crop with this name already exists');
            }
        }

        Object.assign(crop, updateCropDto);
        const updatedCrop = await this.cropRepository.save(crop);

        this.logger.info('Crop updated successfully', {
            cropId: crop.id,
            tenantId,
        });

        return this.convertToResponse(updatedCrop);
    }

    /**
     * Delete crop
     */
    async deleteCrop(id: string, tenantId: string): Promise<void> {
        const crop = await this.cropRepository.findOne({
            where: { id, tenantId },
            relations: ['cropSchedules'],
        });

        if (!crop) {
            throw new NotFoundException('Crop not found');
        }

        // Check for active crop schedules
        const activeCropSchedules = crop.cropSchedules?.filter(
            schedule => schedule.status === 'PLANTED' || schedule.status === 'GROWING'
        );

        if (activeCropSchedules && activeCropSchedules.length > 0) {
            throw new ConflictException(
                'Cannot delete crop with active schedules. Please complete or cancel active schedules first.'
            );
        }

        await this.cropRepository.remove(crop);

        this.logger.info('Crop deleted successfully', {
            cropId: crop.id,
            tenantId,
        });
    }

    /**
     * Get crops by category
     */
    async findByCategory(category: string, tenantId: string): Promise<CropResponse[]> {
        const crops = await this.cropRepository.find({
            where: { category, tenantId },
            relations: ['varieties'],
            order: { name: 'ASC' },
        });

        return crops.map(crop => this.convertToResponse(crop));
    }

    /**
     * Get all categories
     */
    async getCategories(tenantId: string): Promise<string[]> {
        const crops = await this.cropRepository.find({
            where: { tenantId },
            select: ['category'],
        });

        const categories = [...new Set(crops.map(crop => crop.category).filter(Boolean))];
        return categories.sort();
    }

    /**
     * Convert Crop entity to response format
     */
    private convertToResponse(crop: Crop): CropResponse {
        return {
            id: crop.id,
            tenantId: crop.tenantId,
            name: crop.name,
            description: crop.description,
            category: crop.category,
            metadata: crop.metadata,
            createdAt: crop.createdAt,
            updatedAt: crop.updatedAt,
        };
    }
}