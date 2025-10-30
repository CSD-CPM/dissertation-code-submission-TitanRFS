import { Injectable, NotFoundException, BadRequestException, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { Shift, ShiftStatus } from '../entities/shift.entity';
import { Staff } from '../entities/staff.entity';
import { CreateShiftRequest, UpdateShiftRequest, PaginatedResponse } from '../schemas/task-staff.schemas';
import { PaginationQuery } from '../schemas/common.schemas';

@Injectable()
export class ShiftService {
    constructor(
        @InjectRepository(Shift)
        private readonly shiftRepository: Repository<Shift>,
        @InjectRepository(Staff)
        private readonly staffRepository: Repository<Staff>,
        @Inject(CACHE_MANAGER)
        private readonly cacheManager: Cache,
    ) { }

    async createShift(
        createShiftDto: CreateShiftRequest,
        tenantId: string,
        createdBy: string,
    ): Promise<Shift> {
        // Verify staff exists
        const staff = await this.staffRepository.findOne({
            where: { id: createShiftDto.staffId, tenantId, isActive: true },
        });

        if (!staff) {
            throw new NotFoundException(`Staff member with ID ${createShiftDto.staffId} not found`);
        }

        // Check for overlapping shifts
        const overlappingShift = await this.shiftRepository
            .createQueryBuilder('shift')
            .where('shift.staffId = :staffId', { staffId: createShiftDto.staffId })
            .andWhere('shift.tenantId = :tenantId', { tenantId })
            .andWhere('shift.status != :cancelled', { cancelled: ShiftStatus.CANCELLED })
            .andWhere(
                '(shift.startTime < :endTime AND shift.endTime > :startTime)',
                {
                    startTime: createShiftDto.startTime,
                    endTime: createShiftDto.endTime,
                }
            )
            .getOne();

        if (overlappingShift) {
            throw new BadRequestException('Shift overlaps with existing shift');
        }

        const shift = new Shift();
        Object.assign(shift, createShiftDto);
        shift.tenantId = tenantId;
        shift.createdBy = createdBy;

        return await this.shiftRepository.save(shift) as unknown as Shift;
    }

    async findAllShifts(
        tenantId: string,
        pagination: PaginationQuery,
    ): Promise<PaginatedResponse<Shift>> {
        const queryBuilder = this.shiftRepository
            .createQueryBuilder('shift')
            .leftJoinAndSelect('shift.staff', 'staff')
            .where('shift.tenantId = :tenantId', { tenantId });

        // Get total count
        const total = await queryBuilder.getCount();

        // Get paginated results
        const data = await queryBuilder
            .orderBy('shift.startTime', 'DESC')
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

    async findShiftById(id: string, tenantId: string): Promise<Shift> {
        const shift = await this.shiftRepository.findOne({
            where: { id, tenantId },
            relations: ['staff'],
        });

        if (!shift) {
            throw new NotFoundException(`Shift with ID ${id} not found`);
        }

        return shift;
    }

    async updateShift(
        id: string,
        updateShiftDto: UpdateShiftRequest,
        tenantId: string,
    ): Promise<Shift> {
        const shift = await this.findShiftById(id, tenantId);

        // Don't allow updates to completed shifts
        if (shift.status === ShiftStatus.COMPLETED) {
            throw new BadRequestException('Cannot update completed shift');
        }

        // Check for overlapping shifts if times are being updated
        if (updateShiftDto.startTime || updateShiftDto.endTime) {
            const startTime = updateShiftDto.startTime || shift.startTime;
            const endTime = updateShiftDto.endTime || shift.endTime;

            const overlappingShift = await this.shiftRepository
                .createQueryBuilder('shift')
                .where('shift.staffId = :staffId', { staffId: shift.staffId })
                .andWhere('shift.tenantId = :tenantId', { tenantId })
                .andWhere('shift.id != :id', { id })
                .andWhere('shift.status != :cancelled', { cancelled: ShiftStatus.CANCELLED })
                .andWhere(
                    '(shift.startTime < :endTime AND shift.endTime > :startTime)',
                    { startTime, endTime }
                )
                .getOne();

            if (overlappingShift) {
                throw new BadRequestException('Updated shift would overlap with existing shift');
            }
        }

        Object.assign(shift, updateShiftDto);

        // Calculate total hours if both actual times are set
        if (shift.actualStartTime && shift.actualEndTime) {
            const totalMs = shift.actualEndTime.getTime() - shift.actualStartTime.getTime();
            const totalHours = totalMs / (1000 * 60 * 60);
            const breakHours = (shift.breakDuration || 0) / 60;
            shift.totalHours = Math.max(0, totalHours - breakHours);
        }

        return await this.shiftRepository.save(shift) as unknown as Shift;
    }

    async deleteShift(id: string, tenantId: string): Promise<void> {
        const shift = await this.findShiftById(id, tenantId);

        // Don't allow deletion of started or completed shifts
        if (shift.status === ShiftStatus.STARTED || shift.status === ShiftStatus.COMPLETED) {
            throw new BadRequestException('Cannot delete started or completed shift');
        }

        await this.shiftRepository.remove(shift);

        // Clear cache
        await this.cacheManager.del(`staff-shifts-${shift.staffId}`);
    }

    async startShift(id: string, tenantId: string): Promise<Shift> {
        const shift = await this.findShiftById(id, tenantId);

        if (shift.status !== ShiftStatus.SCHEDULED) {
            throw new BadRequestException('Only scheduled shifts can be started');
        }

        shift.status = ShiftStatus.STARTED;
        shift.actualStartTime = new Date();

        return await this.shiftRepository.save(shift) as unknown as Shift;
    }

    async endShift(id: string, tenantId: string): Promise<Shift> {
        const shift = await this.findShiftById(id, tenantId);

        if (shift.status !== ShiftStatus.STARTED) {
            throw new BadRequestException('Only started shifts can be ended');
        }

        shift.status = ShiftStatus.COMPLETED;
        shift.actualEndTime = new Date();

        // Calculate total hours
        if (shift.actualStartTime) {
            const totalMs = shift.actualEndTime.getTime() - shift.actualStartTime.getTime();
            const totalHours = totalMs / (1000 * 60 * 60);
            const breakHours = (shift.breakDuration || 0) / 60;
            shift.totalHours = Math.max(0, totalHours - breakHours);
        }

        return await this.shiftRepository.save(shift) as unknown as Shift;
    }

    async getStaffShifts(
        staffId: string,
        tenantId: string,
        startDate?: Date,
        endDate?: Date,
    ): Promise<Shift[]> {
        const cacheKey = `staff-shifts-${staffId}-${startDate?.toISOString()}-${endDate?.toISOString()}`;

        // Try cache first
        const cached = await this.cacheManager.get<Shift[]>(cacheKey);
        if (cached) {
            return cached;
        }

        const queryBuilder = this.shiftRepository
            .createQueryBuilder('shift')
            .where('shift.staffId = :staffId', { staffId })
            .andWhere('shift.tenantId = :tenantId', { tenantId });

        if (startDate) {
            queryBuilder.andWhere('shift.startTime >= :startDate', { startDate });
        }

        if (endDate) {
            queryBuilder.andWhere('shift.startTime <= :endDate', { endDate });
        }

        const shifts = await queryBuilder
            .orderBy('shift.startTime', 'DESC')
            .getMany();

        // Cache for 5 minutes
        await this.cacheManager.set(cacheKey, shifts, 300);

        return shifts;
    }
}