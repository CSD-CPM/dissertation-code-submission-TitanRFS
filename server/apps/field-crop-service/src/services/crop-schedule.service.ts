import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { CropSchedule, CropScheduleStatus } from '../entities/crop-schedule.entity';
import { Field } from '../entities/field.entity';
import { Crop } from '../entities/crop.entity';
import { Variety } from '../entities/variety.entity';
import { logger } from '../utils/logger';
import {
    CreateCropScheduleRequest,
    UpdateCropScheduleRequest,
    CropScheduleQuery,
    CropSchedule as CropScheduleResponse,
} from '../schemas/field-crop.schemas';
import { PaginationQuery, PaginatedResponse } from '../schemas/common.schemas';

@Injectable()
export class CropScheduleService {
    private readonly logger = logger.child({ service: 'CropScheduleService' });

    constructor(
        @InjectRepository(CropSchedule)
        private readonly cropScheduleRepository: Repository<CropSchedule>,
        @InjectRepository(Field)
        private readonly fieldRepository: Repository<Field>,
        @InjectRepository(Crop)
        private readonly cropRepository: Repository<Crop>,
        @InjectRepository(Variety)
        private readonly varietyRepository: Repository<Variety>,
    ) { }

    /**
     * Create a new crop schedule
     */
    async createCropSchedule(
        createScheduleDto: CreateCropScheduleRequest,
        tenantId: string,
    ): Promise<CropScheduleResponse> {
        this.logger.info('Creating new crop schedule', {
            fieldId: createScheduleDto.fieldId,
            cropId: createScheduleDto.cropId,
            season: createScheduleDto.season,
            tenantId,
        });

        // Verify field exists and belongs to tenant
        const field = await this.fieldRepository.findOne({
            where: { id: createScheduleDto.fieldId, tenantId },
        });

        if (!field) {
            throw new NotFoundException('Field not found');
        }

        // Verify crop exists and belongs to tenant
        const crop = await this.cropRepository.findOne({
            where: { id: createScheduleDto.cropId, tenantId },
        });

        if (!crop) {
            throw new NotFoundException('Crop not found');
        }

        // Verify variety exists if provided
        if (createScheduleDto.varietyId) {
            const variety = await this.varietyRepository.findOne({
                where: { id: createScheduleDto.varietyId, cropId: createScheduleDto.cropId },
            });

            if (!variety) {
                throw new NotFoundException('Variety not found for this crop');
            }
        }

        // Convert string dates to Date objects
        const plantingDate = new Date(createScheduleDto.plantingDate);
        const expectedHarvestDate = new Date(createScheduleDto.expectedHarvestDate);

        // Validate dates
        if (plantingDate >= expectedHarvestDate) {
            throw new BadRequestException('Planting date must be before expected harvest date');
        }

        // Check for overlapping schedules on the same field
        const overlappingSchedule = await this.cropScheduleRepository
            .createQueryBuilder('schedule')
            .where('schedule.tenantId = :tenantId', { tenantId })
            .andWhere('schedule.fieldId = :fieldId', { fieldId: createScheduleDto.fieldId })
            .andWhere('schedule.status IN (:...activeStatuses)', {
                activeStatuses: [CropScheduleStatus.PLANNED, CropScheduleStatus.PLANTED, CropScheduleStatus.GROWING]
            })
            .andWhere(
                '(schedule.plantingDate <= :expectedHarvestDate AND schedule.expectedHarvestDate >= :plantingDate)',
                { plantingDate, expectedHarvestDate }
            )
            .getOne();

        if (overlappingSchedule) {
            throw new BadRequestException(
                'Field has an overlapping active crop schedule during this period'
            );
        }

        // Create crop schedule entity
        const cropSchedule = this.cropScheduleRepository.create({
            ...createScheduleDto,
            tenantId,
            plantingDate,
            expectedHarvestDate,
            status: CropScheduleStatus.PLANNED,
        });

        const savedSchedule = await this.cropScheduleRepository.save(cropSchedule);

        this.logger.info('Crop schedule created successfully', {
            scheduleId: savedSchedule.id,
            fieldId: savedSchedule.fieldId,
            cropId: savedSchedule.cropId,
            tenantId,
        });

        return this.convertToResponse(savedSchedule);
    }

    /**
     * Find crop schedule by ID
     */
    async findById(id: string, tenantId: string): Promise<CropScheduleResponse | null> {
        const schedule = await this.cropScheduleRepository.findOne({
            where: { id, tenantId },
            relations: ['field', 'crop', 'variety', 'operations'],
        });

        if (!schedule) {
            return null;
        }

        return this.convertToResponse(schedule);
    }

    /**
     * Get paginated list of crop schedules with filtering
     */
    async findCropSchedules(
        pagination: PaginationQuery,
        tenantId: string,
        filters?: CropScheduleQuery,
    ): Promise<PaginatedResponse<CropScheduleResponse>> {
        const { limit, offset } = pagination;

        let queryBuilder = this.cropScheduleRepository
            .createQueryBuilder('schedule')
            .leftJoinAndSelect('schedule.field', 'field')
            .leftJoinAndSelect('schedule.crop', 'crop')
            .leftJoinAndSelect('schedule.variety', 'variety')
            .where('schedule.tenantId = :tenantId', { tenantId });

        // Apply filters
        queryBuilder = this.applyScheduleFilters(queryBuilder, filters);

        // Get total count
        const total = await queryBuilder.getCount();

        // Get paginated results
        const schedules = await queryBuilder
            .orderBy('schedule.plantingDate', 'DESC')
            .skip(offset)
            .take(limit)
            .getMany();

        const convertedSchedules = schedules.map(schedule => this.convertToResponse(schedule));

        return {
            data: convertedSchedules,
            total,
            limit,
            offset,
            hasMore: offset + limit < total,
        };
    }

    /**
     * Update crop schedule
     */
    async updateCropSchedule(
        id: string,
        updateScheduleDto: UpdateCropScheduleRequest,
        tenantId: string,
    ): Promise<CropScheduleResponse> {
        const schedule = await this.cropScheduleRepository.findOne({
            where: { id, tenantId },
        });

        if (!schedule) {
            throw new NotFoundException('Crop schedule not found');
        }

        // Convert string dates to Date objects if provided
        const updates: any = { ...updateScheduleDto };
        if (updateScheduleDto.plantingDate) {
            updates.plantingDate = new Date(updateScheduleDto.plantingDate);
        }
        if (updateScheduleDto.expectedHarvestDate) {
            updates.expectedHarvestDate = new Date(updateScheduleDto.expectedHarvestDate);
        }
        if (updateScheduleDto.actualHarvestDate) {
            updates.actualHarvestDate = new Date(updateScheduleDto.actualHarvestDate);
        }

        // Validate date logic if dates are being updated
        const newPlantingDate = updates.plantingDate || schedule.plantingDate;
        const newExpectedHarvestDate = updates.expectedHarvestDate || schedule.expectedHarvestDate;

        if (newPlantingDate >= newExpectedHarvestDate) {
            throw new BadRequestException('Planting date must be before expected harvest date');
        }

        // Validate status transitions
        if (updateScheduleDto.status) {
            this.validateStatusTransition(schedule.status, updateScheduleDto.status as CropScheduleStatus);
        }

        Object.assign(schedule, updates);
        const updatedSchedule = await this.cropScheduleRepository.save(schedule);

        this.logger.info('Crop schedule updated successfully', {
            scheduleId: schedule.id,
            tenantId,
        });

        return this.convertToResponse(updatedSchedule);
    }

    /**
     * Delete crop schedule
     */
    async deleteCropSchedule(id: string, tenantId: string): Promise<void> {
        const schedule = await this.cropScheduleRepository.findOne({
            where: { id, tenantId },
            relations: ['operations'],
        });

        if (!schedule) {
            throw new NotFoundException('Crop schedule not found');
        }

        // Check if schedule can be deleted (only if not in active growing phase)
        if (schedule.status === CropScheduleStatus.GROWING) {
            throw new BadRequestException(
                'Cannot delete crop schedule that is currently growing. Please harvest or cancel first.'
            );
        }

        await this.cropScheduleRepository.remove(schedule);

        this.logger.info('Crop schedule deleted successfully', {
            scheduleId: schedule.id,
            tenantId,
        });
    }

    /**
     * Get schedules by field
     */
    async findByFieldId(fieldId: string, tenantId: string): Promise<CropScheduleResponse[]> {
        const schedules = await this.cropScheduleRepository.find({
            where: { fieldId, tenantId },
            relations: ['crop', 'variety'],
            order: { plantingDate: 'DESC' },
        });

        return schedules.map(schedule => this.convertToResponse(schedule));
    }

    /**
     * Get active schedules (planted or growing)
     */
    async findActiveSchedules(tenantId: string): Promise<CropScheduleResponse[]> {
        const schedules = await this.cropScheduleRepository.find({
            where: {
                tenantId,
                status: [CropScheduleStatus.PLANTED, CropScheduleStatus.GROWING] as any,
            },
            relations: ['field', 'crop', 'variety'],
            order: { plantingDate: 'ASC' },
        });

        return schedules.map(schedule => this.convertToResponse(schedule));
    }

    /**
     * Apply crop schedule filters to query builder
     */
    private applyScheduleFilters(
        queryBuilder: SelectQueryBuilder<CropSchedule>,
        filters?: CropScheduleQuery,
    ): SelectQueryBuilder<CropSchedule> {
        if (!filters) {
            return queryBuilder;
        }

        if (filters.fieldId) {
            queryBuilder.andWhere('schedule.fieldId = :fieldId', { fieldId: filters.fieldId });
        }

        if (filters.cropId) {
            queryBuilder.andWhere('schedule.cropId = :cropId', { cropId: filters.cropId });
        }

        if (filters.season) {
            queryBuilder.andWhere('LOWER(schedule.season) LIKE LOWER(:season)', {
                season: `%${filters.season}%`,
            });
        }

        if (filters.status) {
            queryBuilder.andWhere('schedule.status = :status', { status: filters.status });
        }

        return queryBuilder;
    }

    /**
     * Validate status transitions
     */
    private validateStatusTransition(currentStatus: CropScheduleStatus, newStatus: CropScheduleStatus): void {
        const validTransitions: Record<CropScheduleStatus, CropScheduleStatus[]> = {
            [CropScheduleStatus.PLANNED]: [CropScheduleStatus.PLANTED, CropScheduleStatus.CANCELLED],
            [CropScheduleStatus.PLANTED]: [CropScheduleStatus.GROWING, CropScheduleStatus.CANCELLED],
            [CropScheduleStatus.GROWING]: [CropScheduleStatus.HARVESTED, CropScheduleStatus.CANCELLED],
            [CropScheduleStatus.HARVESTED]: [], // Terminal state
            [CropScheduleStatus.CANCELLED]: [], // Terminal state
        };

        if (!validTransitions[currentStatus].includes(newStatus)) {
            throw new BadRequestException(
                `Invalid status transition from ${currentStatus} to ${newStatus}`
            );
        }
    }

    /**
     * Convert CropSchedule entity to response format
     */
    private convertToResponse(schedule: CropSchedule): CropScheduleResponse {
        return {
            id: schedule.id,
            tenantId: schedule.tenantId,
            fieldId: schedule.fieldId,
            cropId: schedule.cropId,
            varietyId: schedule.varietyId,
            season: schedule.season,
            plantingDate: schedule.plantingDate,
            expectedHarvestDate: schedule.expectedHarvestDate,
            actualHarvestDate: schedule.actualHarvestDate,
            status: schedule.status,
            notes: schedule.notes,
            metadata: schedule.metadata,
            createdAt: schedule.createdAt,
            updatedAt: schedule.updatedAt,
        };
    }
}