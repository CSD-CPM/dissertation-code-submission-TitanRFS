import { Injectable, NotFoundException, BadRequestException, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { Timesheet, TimesheetStatus } from '../entities/timesheet.entity';
import { Staff } from '../entities/staff.entity';
import { Task } from '../entities/task.entity';
import { CreateTimesheetRequest, UpdateTimesheetRequest, TimesheetQuery, PaginatedResponse } from '../schemas/task-staff.schemas';
import { PaginationQuery } from '../schemas/common.schemas';

@Injectable()
export class TimesheetService {
    constructor(
        @InjectRepository(Timesheet)
        private readonly timesheetRepository: Repository<Timesheet>,
        @InjectRepository(Staff)
        private readonly staffRepository: Repository<Staff>,
        @InjectRepository(Task)
        private readonly taskRepository: Repository<Task>,
        @Inject(CACHE_MANAGER)
        private readonly cacheManager: Cache,
    ) { }

    async createTimesheet(
        createTimesheetDto: CreateTimesheetRequest,
        tenantId: string,
    ): Promise<Timesheet> {
        // Verify staff exists
        const staff = await this.staffRepository.findOne({
            where: { id: createTimesheetDto.staffId, tenantId, isActive: true },
        });

        if (!staff) {
            throw new NotFoundException(`Staff member with ID ${createTimesheetDto.staffId} not found`);
        }

        // Verify task exists if provided
        if (createTimesheetDto.taskId) {
            const task = await this.taskRepository.findOne({
                where: { id: createTimesheetDto.taskId, tenantId },
            });

            if (!task) {
                throw new NotFoundException(`Task with ID ${createTimesheetDto.taskId} not found`);
            }
        }

        const timesheet = new Timesheet();
        Object.assign(timesheet, createTimesheetDto);
        timesheet.tenantId = tenantId;

        // Calculate total hours
        const totalMs = timesheet.endTime.getTime() - timesheet.startTime.getTime();
        const totalHours = totalMs / (1000 * 60 * 60);
        const breakHours = (timesheet.breakDuration || 0) / 60;
        timesheet.totalHours = Math.max(0, totalHours - breakHours);

        return await this.timesheetRepository.save(timesheet) as unknown as Timesheet;
    }

    async findAllTimesheets(
        tenantId: string,
        query: TimesheetQuery,
        pagination: PaginationQuery,
    ): Promise<PaginatedResponse<Timesheet>> {
        const queryBuilder = this.timesheetRepository
            .createQueryBuilder('timesheet')
            .leftJoinAndSelect('timesheet.staff', 'staff')
            .leftJoinAndSelect('timesheet.task', 'task')
            .where('timesheet.tenantId = :tenantId', { tenantId });

        // Apply filters
        if (query.staffId) {
            queryBuilder.andWhere('timesheet.staffId = :staffId', { staffId: query.staffId });
        }

        if (query.taskId) {
            queryBuilder.andWhere('timesheet.taskId = :taskId', { taskId: query.taskId });
        }

        if (query.status) {
            queryBuilder.andWhere('timesheet.status = :status', { status: query.status });
        }

        if (query.startDate) {
            queryBuilder.andWhere('timesheet.date >= :startDate', { startDate: query.startDate });
        }

        if (query.endDate) {
            queryBuilder.andWhere('timesheet.date <= :endDate', { endDate: query.endDate });
        }

        // Get total count
        const total = await queryBuilder.getCount();

        // Get paginated results
        const data = await queryBuilder
            .orderBy('timesheet.date', 'DESC')
            .addOrderBy('timesheet.startTime', 'DESC')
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

    async findTimesheetById(id: string, tenantId: string): Promise<Timesheet> {
        const timesheet = await this.timesheetRepository.findOne({
            where: { id, tenantId },
            relations: ['staff', 'task'],
        });

        if (!timesheet) {
            throw new NotFoundException(`Timesheet with ID ${id} not found`);
        }

        return timesheet;
    }

    async updateTimesheet(
        id: string,
        updateTimesheetDto: UpdateTimesheetRequest,
        tenantId: string,
    ): Promise<Timesheet> {
        const timesheet = await this.findTimesheetById(id, tenantId);

        // Don't allow updates to approved timesheets
        if (timesheet.status === TimesheetStatus.APPROVED) {
            throw new BadRequestException('Cannot update approved timesheet');
        }

        Object.assign(timesheet, updateTimesheetDto);

        // Recalculate total hours if times are updated
        if (updateTimesheetDto.startTime || updateTimesheetDto.endTime || updateTimesheetDto.breakDuration !== undefined) {
            const totalMs = timesheet.endTime.getTime() - timesheet.startTime.getTime();
            const totalHours = totalMs / (1000 * 60 * 60);
            const breakHours = (timesheet.breakDuration || 0) / 60;
            timesheet.totalHours = Math.max(0, totalHours - breakHours);
        }

        return await this.timesheetRepository.save(timesheet) as unknown as Timesheet;
    }

    async deleteTimesheet(id: string, tenantId: string): Promise<void> {
        const timesheet = await this.findTimesheetById(id, tenantId);

        // Don't allow deletion of submitted or approved timesheets
        if (timesheet.status === TimesheetStatus.SUBMITTED || timesheet.status === TimesheetStatus.APPROVED) {
            throw new BadRequestException('Cannot delete submitted or approved timesheet');
        }

        await this.timesheetRepository.remove(timesheet);

        // Clear related caches
        await this.clearTimesheetCaches(timesheet.staffId, timesheet.taskId);
    }

    async submitTimesheet(id: string, tenantId: string): Promise<Timesheet> {
        const timesheet = await this.findTimesheetById(id, tenantId);

        if (timesheet.status !== TimesheetStatus.DRAFT) {
            throw new BadRequestException('Only draft timesheets can be submitted');
        }

        timesheet.status = TimesheetStatus.SUBMITTED;
        timesheet.submittedAt = new Date();

        return await this.timesheetRepository.save(timesheet) as unknown as Timesheet;
    }

    async approveTimesheet(id: string, tenantId: string, approvedBy: string): Promise<Timesheet> {
        const timesheet = await this.findTimesheetById(id, tenantId);

        if (timesheet.status !== TimesheetStatus.SUBMITTED) {
            throw new BadRequestException('Only submitted timesheets can be approved');
        }

        timesheet.status = TimesheetStatus.APPROVED;
        timesheet.approvedBy = approvedBy;
        timesheet.approvedAt = new Date();

        return await this.timesheetRepository.save(timesheet) as unknown as Timesheet;
    }

    async rejectTimesheet(id: string, tenantId: string): Promise<Timesheet> {
        const timesheet = await this.findTimesheetById(id, tenantId);

        if (timesheet.status !== TimesheetStatus.SUBMITTED) {
            throw new BadRequestException('Only submitted timesheets can be rejected');
        }

        timesheet.status = TimesheetStatus.REJECTED;

        return await this.timesheetRepository.save(timesheet) as unknown as Timesheet;
    }

    async getStaffTimesheets(
        staffId: string,
        tenantId: string,
        startDate?: Date,
        endDate?: Date,
    ): Promise<Timesheet[]> {
        const cacheKey = `staff-timesheets-${staffId}-${startDate?.toISOString()}-${endDate?.toISOString()}`;

        // Try cache first
        const cached = await this.cacheManager.get<Timesheet[]>(cacheKey);
        if (cached) {
            return cached;
        }

        const queryBuilder = this.timesheetRepository
            .createQueryBuilder('timesheet')
            .leftJoinAndSelect('timesheet.task', 'task')
            .where('timesheet.staffId = :staffId', { staffId })
            .andWhere('timesheet.tenantId = :tenantId', { tenantId });

        if (startDate) {
            queryBuilder.andWhere('timesheet.date >= :startDate', { startDate });
        }

        if (endDate) {
            queryBuilder.andWhere('timesheet.date <= :endDate', { endDate });
        }

        const timesheets = await queryBuilder
            .orderBy('timesheet.date', 'DESC')
            .addOrderBy('timesheet.startTime', 'DESC')
            .getMany();

        // Cache for 5 minutes
        await this.cacheManager.set(cacheKey, timesheets, 300);

        return timesheets;
    }

    async getTaskTimesheets(taskId: string, tenantId: string): Promise<Timesheet[]> {
        const cacheKey = `task-timesheets-${taskId}`;

        // Try cache first
        const cached = await this.cacheManager.get<Timesheet[]>(cacheKey);
        if (cached) {
            return cached;
        }

        const timesheets = await this.timesheetRepository.find({
            where: { taskId, tenantId },
            relations: ['staff'],
            order: { date: 'DESC', startTime: 'DESC' },
        });

        // Cache for 5 minutes
        await this.cacheManager.set(cacheKey, timesheets, 300);

        return timesheets;
    }

    private async clearTimesheetCaches(staffId: string, taskId?: string): Promise<void> {
        const cacheKeys = [`staff-timesheets-${staffId}`];

        if (taskId) {
            cacheKeys.push(`task-timesheets-${taskId}`);
        }

        await Promise.all(cacheKeys.map(key => this.cacheManager.del(key)));
    }
}