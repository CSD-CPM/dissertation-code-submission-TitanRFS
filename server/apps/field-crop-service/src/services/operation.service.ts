import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { Operation } from '../entities/operation.entity';
import { CropSchedule } from '../entities/crop-schedule.entity';
import { logger } from '../utils/logger';
import {
    CreateOperationRequest,
    UpdateOperationRequest,
    OperationQuery,
    Operation as OperationResponse,
} from '../schemas/field-crop.schemas';
import { PaginationQuery, PaginatedResponse } from '../schemas/common.schemas';

@Injectable()
export class OperationService {
    private readonly logger = logger.child({ service: 'OperationService' });

    constructor(
        @InjectRepository(Operation)
        private readonly operationRepository: Repository<Operation>,
        @InjectRepository(CropSchedule)
        private readonly cropScheduleRepository: Repository<CropSchedule>,
    ) { }

    /**
     * Create a new operation
     */
    async createOperation(
        createOperationDto: CreateOperationRequest,
        tenantId: string,
    ): Promise<OperationResponse> {
        this.logger.info('Creating new operation', {
            scheduleId: createOperationDto.scheduleId,
            type: createOperationDto.type,
            tenantId,
        });

        // Verify crop schedule exists and belongs to tenant
        const schedule = await this.cropScheduleRepository.findOne({
            where: { id: createOperationDto.scheduleId, tenantId },
        });

        if (!schedule) {
            throw new NotFoundException('Crop schedule not found');
        }

        // Convert string date to Date object
        const operationDate = new Date(createOperationDto.date);

        // Validate operation date is within reasonable bounds
        if (operationDate < schedule.plantingDate) {
            throw new BadRequestException('Operation date cannot be before planting date');
        }

        if (schedule.actualHarvestDate && operationDate > schedule.actualHarvestDate) {
            throw new BadRequestException('Operation date cannot be after harvest date');
        }

        // Create operation entity
        const operation = this.operationRepository.create({
            scheduleId: createOperationDto.scheduleId,
            type: createOperationDto.type as any,
            date: operationDate,
            notes: createOperationDto.notes,
            cost: createOperationDto.cost,
            duration: createOperationDto.duration,
            weather: createOperationDto.weather,
            metadata: createOperationDto.metadata,
            tenantId,
        });

        const savedOperation = await this.operationRepository.save(operation);

        this.logger.info('Operation created successfully', {
            operationId: savedOperation.id,
            scheduleId: savedOperation.scheduleId,
            type: savedOperation.type,
            tenantId,
        });

        return this.convertToResponse(savedOperation);
    }

    /**
     * Find operation by ID
     */
    async findById(id: string, tenantId: string): Promise<OperationResponse | null> {
        const operation = await this.operationRepository.findOne({
            where: { id, tenantId },
            relations: ['schedule', 'attachments'],
        });

        if (!operation) {
            return null;
        }

        return this.convertToResponse(operation);
    }

    /**
     * Get paginated list of operations with filtering
     */
    async findOperations(
        pagination: PaginationQuery,
        tenantId: string,
        filters?: OperationQuery,
    ): Promise<PaginatedResponse<OperationResponse>> {
        const { limit, offset } = pagination;

        let queryBuilder = this.operationRepository
            .createQueryBuilder('operation')
            .leftJoinAndSelect('operation.schedule', 'schedule')
            .leftJoinAndSelect('schedule.field', 'field')
            .leftJoinAndSelect('schedule.crop', 'crop')
            .where('operation.tenantId = :tenantId', { tenantId });

        // Apply filters
        queryBuilder = this.applyOperationFilters(queryBuilder, filters);

        // Get total count
        const total = await queryBuilder.getCount();

        // Get paginated results
        const operations = await queryBuilder
            .orderBy('operation.date', 'DESC')
            .skip(offset)
            .take(limit)
            .getMany();

        const convertedOperations = operations.map(operation => this.convertToResponse(operation));

        return {
            data: convertedOperations,
            total,
            limit,
            offset,
            hasMore: offset + limit < total,
        };
    }

    /**
     * Update operation
     */
    async updateOperation(
        id: string,
        updateOperationDto: UpdateOperationRequest,
        tenantId: string,
    ): Promise<OperationResponse> {
        const operation = await this.operationRepository.findOne({
            where: { id, tenantId },
            relations: ['schedule'],
        });

        if (!operation) {
            throw new NotFoundException('Operation not found');
        }

        // Convert string date to Date object if provided
        const updates: any = { ...updateOperationDto };
        if (updateOperationDto.date) {
            updates.date = new Date(updateOperationDto.date);

            // Validate new date is within reasonable bounds
            if (updates.date < operation.schedule.plantingDate) {
                throw new BadRequestException('Operation date cannot be before planting date');
            }

            if (operation.schedule.actualHarvestDate && updates.date > operation.schedule.actualHarvestDate) {
                throw new BadRequestException('Operation date cannot be after harvest date');
            }
        }

        Object.assign(operation, updates);
        const updatedOperation = await this.operationRepository.save(operation);

        this.logger.info('Operation updated successfully', {
            operationId: operation.id,
            tenantId,
        });

        return this.convertToResponse(updatedOperation);
    }

    /**
     * Delete operation
     */
    async deleteOperation(id: string, tenantId: string): Promise<void> {
        const operation = await this.operationRepository.findOne({
            where: { id, tenantId },
            relations: ['attachments'],
        });

        if (!operation) {
            throw new NotFoundException('Operation not found');
        }

        await this.operationRepository.remove(operation);

        this.logger.info('Operation deleted successfully', {
            operationId: operation.id,
            tenantId,
        });
    }

    /**
     * Get operations by schedule
     */
    async findByScheduleId(scheduleId: string, tenantId: string): Promise<OperationResponse[]> {
        const operations = await this.operationRepository.find({
            where: { scheduleId, tenantId },
            relations: ['attachments'],
            order: { date: 'ASC' },
        });

        return operations.map(operation => this.convertToResponse(operation));
    }

    /**
     * Get operations by type
     */
    async findByType(type: string, tenantId: string): Promise<OperationResponse[]> {
        const operations = await this.operationRepository.find({
            where: { type: type as any, tenantId },
            relations: ['schedule', 'schedule.field', 'schedule.crop'],
            order: { date: 'DESC' },
        });

        return operations.map(operation => this.convertToResponse(operation));
    }

    /**
     * Get operations within date range
     */
    async findByDateRange(
        startDate: Date,
        endDate: Date,
        tenantId: string,
    ): Promise<OperationResponse[]> {
        const operations = await this.operationRepository
            .createQueryBuilder('operation')
            .leftJoinAndSelect('operation.schedule', 'schedule')
            .leftJoinAndSelect('schedule.field', 'field')
            .leftJoinAndSelect('schedule.crop', 'crop')
            .where('operation.tenantId = :tenantId', { tenantId })
            .andWhere('operation.date >= :startDate', { startDate })
            .andWhere('operation.date <= :endDate', { endDate })
            .orderBy('operation.date', 'ASC')
            .getMany();

        return operations.map(operation => this.convertToResponse(operation));
    }

    /**
     * Apply operation filters to query builder
     */
    private applyOperationFilters(
        queryBuilder: SelectQueryBuilder<Operation>,
        filters?: OperationQuery,
    ): SelectQueryBuilder<Operation> {
        if (!filters) {
            return queryBuilder;
        }

        if (filters.scheduleId) {
            queryBuilder.andWhere('operation.scheduleId = :scheduleId', { scheduleId: filters.scheduleId });
        }

        if (filters.type) {
            queryBuilder.andWhere('operation.type = :type', { type: filters.type });
        }

        if (filters.from) {
            queryBuilder.andWhere('operation.date >= :from', { from: new Date(filters.from) });
        }

        if (filters.to) {
            queryBuilder.andWhere('operation.date <= :to', { to: new Date(filters.to) });
        }

        return queryBuilder;
    }

    /**
     * Convert Operation entity to response format
     */
    private convertToResponse(operation: Operation): OperationResponse {
        return {
            id: operation.id,
            tenantId: operation.tenantId,
            scheduleId: operation.scheduleId,
            type: operation.type,
            date: operation.date,
            notes: operation.notes,
            cost: operation.cost,
            duration: operation.duration,
            weather: operation.weather,
            metadata: operation.metadata,
            createdAt: operation.createdAt,
            updatedAt: operation.updatedAt,
        };
    }
}