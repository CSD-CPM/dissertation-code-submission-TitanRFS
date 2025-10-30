import { Injectable, NotFoundException, BadRequestException, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { TaskAssignment, AssignmentStatus } from '../entities/task-assignment.entity';
import { Task } from '../entities/task.entity';
import { Staff } from '../entities/staff.entity';
import { TaskNotificationService } from './task-notification.service';

@Injectable()
export class TaskAssignmentService {
    constructor(
        @InjectRepository(TaskAssignment)
        private readonly assignmentRepository: Repository<TaskAssignment>,
        @InjectRepository(Task)
        private readonly taskRepository: Repository<Task>,
        @InjectRepository(Staff)
        private readonly staffRepository: Repository<Staff>,
        @Inject(CACHE_MANAGER)
        private readonly cacheManager: Cache,
        private readonly taskNotificationService: TaskNotificationService,
    ) { }

    async assignTask(
        taskId: string,
        staffIds: string[],
        tenantId: string,
        assignedBy: string,
        notes?: string,
    ): Promise<void> {
        // Verify task exists
        const task = await this.taskRepository.findOne({
            where: { id: taskId, tenantId },
        });

        if (!task) {
            throw new NotFoundException(`Task with ID ${taskId} not found`);
        }

        // Verify all staff members exist
        const staff = await this.staffRepository.find({
            where: { 
                id: In(staffIds), 
                tenantId, 
                isActive: true 
            },
        });

        if (staff.length !== staffIds.length) {
            throw new BadRequestException('One or more staff members not found or inactive');
        }

        // Check for existing assignments
        const existingAssignments = await this.assignmentRepository.find({
            where: { 
                taskId, 
                staffId: In(staffIds), 
                tenantId 
            },
        });

        const existingStaffIds = existingAssignments.map(a => a.staffId);
        const newStaffIds = staffIds.filter(id => !existingStaffIds.includes(id));

        // Create new assignments
        const assignments = newStaffIds.map(staffId => {
            const assignment = new TaskAssignment();
            assignment.taskId = taskId;
            assignment.staffId = staffId;
            assignment.tenantId = tenantId;
            assignment.assignedBy = assignedBy;
            assignment.assignedAt = new Date();
            assignment.status = AssignmentStatus.ASSIGNED;
            assignment.notes = notes;
            return assignment;
        });

        if (assignments.length > 0) {
            await this.assignmentRepository.save(assignments);
            
            // Send email notifications to newly assigned staff members
            const newlyAssignedStaff = staff.filter(s => newStaffIds.includes(s.id));
            if (newlyAssignedStaff.length > 0) {
                // Send notifications asynchronously (don't wait for completion)
                this.taskNotificationService.sendTaskAssignmentNotification({
                    task,
                    assignedStaff: newlyAssignedStaff,
                    assignedBy,
                    notes,
                    tenantId,
                }).catch(error => {
                    // Log error but don't fail the assignment
                    console.error('Failed to send task assignment notifications:', error);
                });
            }
        }

        // Clear related caches
        await this.clearAssignmentCaches(taskId, staffIds);
    }

    async removeAssignment(assignmentId: string, tenantId: string): Promise<void> {
        const assignment = await this.assignmentRepository.findOne({
            where: { id: assignmentId, tenantId },
        });

        if (!assignment) {
            throw new NotFoundException(`Assignment with ID ${assignmentId} not found`);
        }

        // Don't allow removal of completed assignments
        if (assignment.status === AssignmentStatus.COMPLETED) {
            throw new BadRequestException('Cannot remove completed assignment');
        }

        await this.assignmentRepository.remove(assignment);

        // Clear related caches
        await this.clearAssignmentCaches(assignment.taskId, [assignment.staffId]);
    }

    async updateAssignmentStatus(
        assignmentId: string,
        status: AssignmentStatus,
        tenantId: string,
        notes?: string,
    ): Promise<TaskAssignment> {
        const assignment = await this.assignmentRepository.findOne({
            where: { id: assignmentId, tenantId },
        });

        if (!assignment) {
            throw new NotFoundException(`Assignment with ID ${assignmentId} not found`);
        }

        // Validate status transition
        this.validateStatusTransition(assignment.status, status);

        assignment.status = status;
        assignment.notes = notes || assignment.notes;

        // Set timestamps based on status
        switch (status) {
            case AssignmentStatus.ACCEPTED:
                assignment.acceptedAt = new Date();
                break;
            case AssignmentStatus.COMPLETED:
                assignment.completedAt = new Date();
                break;
        }

        const updatedAssignment = await this.assignmentRepository.save(assignment);

        // Clear related caches
        await this.clearAssignmentCaches(assignment.taskId, [assignment.staffId]);

        return updatedAssignment as unknown as TaskAssignment;
    }

    async getStaffAssignments(
        staffId: string,
        tenantId: string,
        status?: AssignmentStatus,
    ): Promise<TaskAssignment[]> {
        const cacheKey = `staff-assignments-${staffId}-${status || 'all'}`;

        // Try cache first
        const cached = await this.cacheManager.get<TaskAssignment[]>(cacheKey);
        if (cached) {
            return cached;
        }

        const queryBuilder = this.assignmentRepository
            .createQueryBuilder('assignment')
            .leftJoinAndSelect('assignment.task', 'task')
            .where('assignment.staffId = :staffId', { staffId })
            .andWhere('assignment.tenantId = :tenantId', { tenantId });

        if (status) {
            queryBuilder.andWhere('assignment.status = :status', { status });
        }

        const assignments = await queryBuilder
            .orderBy('assignment.assignedAt', 'DESC')
            .getMany();

        // Cache for 5 minutes
        await this.cacheManager.set(cacheKey, assignments, 300);

        return assignments;
    }

    async getTaskAssignments(taskId: string, tenantId: string): Promise<TaskAssignment[]> {
        const cacheKey = `task-assignments-${taskId}`;

        // Try cache first
        const cached = await this.cacheManager.get<TaskAssignment[]>(cacheKey);
        if (cached) {
            return cached;
        }

        const assignments = await this.assignmentRepository.find({
            where: { taskId, tenantId },
            relations: ['staff'],
            order: { assignedAt: 'ASC' },
        });

        // Cache for 5 minutes
        await this.cacheManager.set(cacheKey, assignments, 300);

        return assignments;
    }

    private validateStatusTransition(currentStatus: AssignmentStatus, newStatus: AssignmentStatus): void {
        const validTransitions: Record<AssignmentStatus, AssignmentStatus[]> = {
            [AssignmentStatus.ASSIGNED]: [AssignmentStatus.ACCEPTED, AssignmentStatus.DECLINED],
            [AssignmentStatus.ACCEPTED]: [AssignmentStatus.IN_PROGRESS],
            [AssignmentStatus.IN_PROGRESS]: [AssignmentStatus.COMPLETED],
            [AssignmentStatus.COMPLETED]: [], // Cannot transition from COMPLETED
            [AssignmentStatus.DECLINED]: [], // Cannot transition from DECLINED
        };

        if (!validTransitions[currentStatus].includes(newStatus)) {
            throw new BadRequestException(
                `Invalid status transition from ${currentStatus} to ${newStatus}`
            );
        }
    }

    private async clearAssignmentCaches(taskId: string, staffIds: string[]): Promise<void> {
        const cacheKeys = [
            `task-assignments-${taskId}`,
            ...staffIds.flatMap(staffId => [
                `staff-assignments-${staffId}-all`,
                `staff-assignments-${staffId}-ASSIGNED`,
                `staff-assignments-${staffId}-ACCEPTED`,
                `staff-assignments-${staffId}-IN_PROGRESS`,
                `staff-assignments-${staffId}-COMPLETED`,
                `staff-assignments-${staffId}-DECLINED`,
            ]),
        ];

        await Promise.all(cacheKeys.map(key => this.cacheManager.del(key)));
    }
}