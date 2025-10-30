import { Injectable, NotFoundException, BadRequestException, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { Staff, StaffStatus } from '../entities/staff.entity';
import { CreateStaffRequest, UpdateStaffRequest, StaffQuery, PaginatedResponse } from '../schemas/task-staff.schemas';
import { PaginationQuery } from '../schemas/common.schemas';

@Injectable()
export class StaffService {
    constructor(
        @InjectRepository(Staff)
        private readonly staffRepository: Repository<Staff>,
        @Inject(CACHE_MANAGER)
        private readonly cacheManager: Cache,
    ) { }

    async createStaff(
        createStaffDto: CreateStaffRequest,
        tenantId: string,
    ): Promise<Staff> {
        // Check if employee ID already exists
        const existingStaff = await this.staffRepository.findOne({
            where: { employeeId: createStaffDto.employeeId, tenantId },
        });

        if (existingStaff) {
            throw new BadRequestException('Employee ID already exists');
        }

        // Check if email already exists
        const existingEmail = await this.staffRepository.findOne({
            where: { email: createStaffDto.email, tenantId },
        });

        if (existingEmail) {
            throw new BadRequestException('Email already exists');
        }

        const staff = new Staff();
        Object.assign(staff, createStaffDto);
        staff.tenantId = tenantId;

        return await this.staffRepository.save(staff) as unknown as Staff;
    }

    async findAllStaff(
        tenantId: string,
        query: StaffQuery,
        pagination: PaginationQuery,
    ): Promise<PaginatedResponse<Staff>> {
        const queryBuilder = this.staffRepository
            .createQueryBuilder('staff')
            .where('staff.tenantId = :tenantId', { tenantId });

        // Apply filters
        if (query.status) {
            queryBuilder.andWhere('staff.status = :status', { status: query.status });
        }

        if (query.department) {
            queryBuilder.andWhere('staff.department = :department', { department: query.department });
        }

        if (query.position) {
            queryBuilder.andWhere('staff.position = :position', { position: query.position });
        }

        if (query.isActive !== undefined) {
            queryBuilder.andWhere('staff.isActive = :isActive', { isActive: query.isActive });
        }

        // Get total count
        const total = await queryBuilder.getCount();

        // Get paginated results
        const data = await queryBuilder
            .orderBy('staff.lastName', 'ASC')
            .addOrderBy('staff.firstName', 'ASC')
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

    async findStaffById(id: string, tenantId: string): Promise<Staff> {
        const cacheKey = `staff-${id}`;

        // Try cache first
        const cached = await this.cacheManager.get<Staff>(cacheKey);
        if (cached) {
            return cached;
        }

        const staff = await this.staffRepository.findOne({
            where: { id, tenantId },
            relations: ['assignments', 'timesheets', 'shifts'],
        });

        if (!staff) {
            throw new NotFoundException(`Staff member with ID ${id} not found`);
        }

        // Cache for 5 minutes
        await this.cacheManager.set(cacheKey, staff, 300);

        return staff;
    }

    async updateStaff(
        id: string,
        updateStaffDto: UpdateStaffRequest,
        tenantId: string,
    ): Promise<Staff> {
        const staff = await this.findStaffById(id, tenantId);

        // Check email uniqueness if being updated
        if (updateStaffDto.email && updateStaffDto.email !== staff.email) {
            const existingEmail = await this.staffRepository.findOne({
                where: { email: updateStaffDto.email, tenantId },
            });

            if (existingEmail) {
                throw new BadRequestException('Email already exists');
            }
        }

        Object.assign(staff, updateStaffDto);
        const updatedStaff = await this.staffRepository.save(staff) as unknown as Staff;

        // Clear cache
        await this.cacheManager.del(`staff-${id}`);

        return updatedStaff;
    }

    async deleteStaff(id: string, tenantId: string): Promise<void> {
        const staff = await this.findStaffById(id, tenantId);

        // Check if staff has active assignments
        const activeAssignments = await this.staffRepository
            .createQueryBuilder('staff')
            .leftJoin('staff.assignments', 'assignment')
            .where('staff.id = :id', { id })
            .andWhere('assignment.completedAt IS NULL')
            .getCount();

        if (activeAssignments > 0) {
            throw new BadRequestException('Cannot delete staff member with active task assignments');
        }

        await this.staffRepository.remove(staff);

        // Clear cache
        await this.cacheManager.del(`staff-${id}`);
    }

    async getActiveStaff(tenantId: string): Promise<Staff[]> {
        const cacheKey = `active-staff-${tenantId}`;

        // Try cache first
        const cached = await this.cacheManager.get<Staff[]>(cacheKey);
        if (cached) {
            return cached;
        }

        const activeStaff = await this.staffRepository.find({
            where: { tenantId, isActive: true, status: StaffStatus.ACTIVE },
            order: { lastName: 'ASC', firstName: 'ASC' },
        });

        // Cache for 10 minutes
        await this.cacheManager.set(cacheKey, activeStaff, 600);

        return activeStaff;
    }
}