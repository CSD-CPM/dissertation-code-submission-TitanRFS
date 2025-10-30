import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Variety } from '../entities/variety.entity';
import { Crop } from '../entities/crop.entity';
import { logger } from '../utils/logger';
import {
    CreateVarietyRequest,
    UpdateVarietyRequest,
    Variety as VarietyResponse,
} from '../schemas/field-crop.schemas';
import { PaginationQuery, PaginatedResponse } from '../schemas/common.schemas';

@Injectable()
export class VarietyService {
    private readonly logger = logger.child({ service: 'VarietyService' });

    constructor(
        @InjectRepository(Variety)
        private readonly varietyRepository: Repository<Variety>,
        @InjectRepository(Crop)
        private readonly cropRepository: Repository<Crop>,
    ) { }

    /**
     * Create a new variety
     */
    async createVariety(
        createVarietyDto: CreateVarietyRequest,
        tenantId: string,
    ): Promise<VarietyResponse> {
        this.logger.info('Creating new variety', {
            name: createVarietyDto.name,
            cropId: createVarietyDto.cropId,
        });

        // Verify crop exists and belongs to tenant
        const crop = await this.cropRepository.findOne({
            where: { id: createVarietyDto.cropId, tenantId },
        });

        if (!crop) {
            throw new NotFoundException('Crop not found');
        }

        // Check for duplicate variety names within the same crop
        const existingVariety = await this.varietyRepository.findOne({
            where: {
                name: createVarietyDto.name,
                cropId: createVarietyDto.cropId
            },
        });

        if (existingVariety) {
            throw new ConflictException('Variety with this name already exists for this crop');
        }

        // Create variety entity
        const variety = this.varietyRepository.create(createVarietyDto);
        const savedVariety = await this.varietyRepository.save(variety);

        this.logger.info('Variety created successfully', {
            varietyId: savedVariety.id,
            name: savedVariety.name,
            cropId: savedVariety.cropId,
        });

        return this.convertToResponse(savedVariety);
    }

    /**
     * Find variety by ID
     */
    async findById(id: string, tenantId: string): Promise<VarietyResponse | null> {
        const variety = await this.varietyRepository.findOne({
            where: { id },
            relations: ['crop'],
        });

        if (!variety || variety.crop.tenantId !== tenantId) {
            return null;
        }

        return this.convertToResponse(variety);
    }

    /**
     * Get varieties by crop ID
     */
    async findByCropId(
        cropId: string,
        tenantId: string,
        pagination?: PaginationQuery,
    ): Promise<PaginatedResponse<VarietyResponse> | VarietyResponse[]> {
        // Verify crop exists and belongs to tenant
        const crop = await this.cropRepository.findOne({
            where: { id: cropId, tenantId },
        });

        if (!crop) {
            throw new NotFoundException('Crop not found');
        }

        let queryBuilder = this.varietyRepository
            .createQueryBuilder('variety')
            .where('variety.cropId = :cropId', { cropId })
            .orderBy('variety.name', 'ASC');

        if (pagination) {
            const { limit, offset } = pagination;
            const total = await queryBuilder.getCount();

            const varieties = await queryBuilder
                .skip(offset)
                .take(limit)
                .getMany();

            const convertedVarieties = varieties.map(variety => this.convertToResponse(variety));

            return {
                data: convertedVarieties,
                total,
                limit,
                offset,
                hasMore: offset + limit < total,
            };
        } else {
            const varieties = await queryBuilder.getMany();
            return varieties.map(variety => this.convertToResponse(variety));
        }
    }

    /**
     * Update variety
     */
    async updateVariety(
        id: string,
        updateVarietyDto: UpdateVarietyRequest,
        tenantId: string,
    ): Promise<VarietyResponse> {
        const variety = await this.varietyRepository.findOne({
            where: { id },
            relations: ['crop'],
        });

        if (!variety || variety.crop.tenantId !== tenantId) {
            throw new NotFoundException('Variety not found');
        }

        // Check for name conflicts if name is being updated
        if (updateVarietyDto.name && updateVarietyDto.name !== variety.name) {
            const existingVariety = await this.varietyRepository.findOne({
                where: {
                    name: updateVarietyDto.name,
                    cropId: variety.cropId
                },
            });

            if (existingVariety) {
                throw new ConflictException('Variety with this name already exists for this crop');
            }
        }

        Object.assign(variety, updateVarietyDto);
        const updatedVariety = await this.varietyRepository.save(variety);

        this.logger.info('Variety updated successfully', {
            varietyId: variety.id,
        });

        return this.convertToResponse(updatedVariety);
    }

    /**
     * Delete variety
     */
    async deleteVariety(id: string, tenantId: string): Promise<void> {
        const variety = await this.varietyRepository.findOne({
            where: { id },
            relations: ['crop', 'cropSchedules'],
        });

        if (!variety || variety.crop.tenantId !== tenantId) {
            throw new NotFoundException('Variety not found');
        }

        // Check for active crop schedules
        const activeCropSchedules = variety.cropSchedules?.filter(
            schedule => schedule.status === 'PLANTED' || schedule.status === 'GROWING'
        );

        if (activeCropSchedules && activeCropSchedules.length > 0) {
            throw new ConflictException(
                'Cannot delete variety with active schedules. Please complete or cancel active schedules first.'
            );
        }

        await this.varietyRepository.remove(variety);

        this.logger.info('Variety deleted successfully', {
            varietyId: variety.id,
        });
    }

    /**
     * Convert Variety entity to response format
     */
    private convertToResponse(variety: Variety): VarietyResponse {
        return {
            id: variety.id,
            cropId: variety.cropId,
            name: variety.name,
            description: variety.description,
            maturityDays: variety.maturityDays,
            yieldPotential: variety.yieldPotential,
            metadata: variety.metadata,
            createdAt: variety.createdAt,
            updatedAt: variety.updatedAt,
        };
    }
}