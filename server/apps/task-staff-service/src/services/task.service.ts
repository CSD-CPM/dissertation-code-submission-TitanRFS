import { Injectable, NotFoundException, BadRequestException, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { Task, TaskStatus } from '../entities/task.entity';
import { TaskAssignment } from '../entities/task-assignment.entity';
import { CreateTaskRequest, UpdateTaskRequest, TaskQuery, PaginatedResponse } from '../schemas/task-staff.schemas';
import { PaginationQuery } from '../schemas/common.schemas';

@Injectable()
export class TaskService {
    constructor(
        @InjectRepository(Task)
        private readonly taskRepository: Repository<Task>,
        @InjectRepository(TaskAssignment)
        private readonly assignmentRepository: Repository<TaskAssignment>,
        @Inject(CACHE_MANAGER)
        private readonly cacheManager: Cache,
    ) { }

    async createTask(
        createTaskDto: CreateTaskRequest,
        tenantId: string,
        createdBy: string,
    ): Promise<Task> {
        const task = new Task();
        Object.assign(task, createTaskDto);
        task.tenantId = tenantId;
        task.createdBy = createdBy;

        return await this.taskRepository.save(task) as unknown as Task;
    }

    async findAllTasks(
        tenantId: string,
        query: TaskQuery,
        pagination: PaginationQuery,
    ): Promise<PaginatedResponse<Task>> {
        const queryBuilder = this.taskRepository
            .createQueryBuilder('task')
            .leftJoinAndSelect('task.assignments', 'assignment')
            .leftJoinAndSelect('assignment.staff', 'staff')
            .where('task.tenantId = :tenantId', { tenantId });

        // Apply filters
        if (query.status) {
            queryBuilder.andWhere('task.status = :status', { status: query.status });
        }

        if (query.priority) {
            queryBuilder.andWhere('task.priority = :priority', { priority: query.priority });
        }

        if (query.fieldId) {
            queryBuilder.andWhere('task.fieldId = :fieldId', { fieldId: query.fieldId });
        }

        if (query.assignedTo) {
            queryBuilder.andWhere('assignment.staffId = :assignedTo', { assignedTo: query.assignedTo });
        }

        if (query.createdBy) {
            queryBuilder.andWhere('task.createdBy = :createdBy', { createdBy: query.createdBy });
        }

        if (query.dueBefore) {
            queryBuilder.andWhere('task.dueDate <= :dueBefore', { dueBefore: query.dueBefore });
        }

        if (query.dueAfter) {
            queryBuilder.andWhere('task.dueDate >= :dueAfter', { dueAfter: query.dueAfter });
        }

        // Get total count
        const total = await queryBuilder.getCount();

        // Get paginated results
        const data = await queryBuilder
            .orderBy('task.priority', 'DESC')
            .addOrderBy('task.dueDate', 'ASC')
            .addOrderBy('task.createdAt', 'DESC')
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

    async findTaskById(id: string, tenantId: string): Promise<Task> {
        const cacheKey = `task-${id}`;

        // Try cache first
        const cached = await this.cacheManager.get<Task>(cacheKey);
        if (cached) {
            return cached;
        }

        const task = await this.taskRepository.findOne({
            where: { id, tenantId },
            relations: ['assignments', 'assignments.staff', 'timesheets'],
        });

        if (!task) {
            throw new NotFoundException(`Task with ID ${id} not found`);
        }

        // Cache for 5 minutes
        await this.cacheManager.set(cacheKey, task, 300);

        return task;
    }

    async updateTask(
        id: string,
        updateTaskDto: UpdateTaskRequest,
        tenantId: string,
    ): Promise<Task> {
        const task = await this.findTaskById(id, tenantId);

        // Handle status transitions
        if (updateTaskDto.status && updateTaskDto.status !== task.status) {
            this.validateStatusTransition(task.status, updateTaskDto.status as TaskStatus);

            // Set completion date when task is marked as done
            if (updateTaskDto.status === TaskStatus.DONE) {
                updateTaskDto.completedDate = new Date();
            }

            // Set start date when task moves to in progress
            if (updateTaskDto.status === TaskStatus.IN_PROGRESS && !task.startDate) {
                updateTaskDto.startDate = new Date();
            }
        }

        Object.assign(task, updateTaskDto);
        const updatedTask = await this.taskRepository.save(task) as unknown as Task;

        // Clear cache
        await this.cacheManager.del(`task-${id}`);

        return updatedTask;
    }

    async deleteTask(id: string, tenantId: string): Promise<void> {
        const task = await this.taskRepository.findOne({
            where: { id, tenantId },
        });

        if (!task) {
            throw new NotFoundException(`Task with ID ${id} not found`);
        }

        // First, delete all assignments for this task
        await this.assignmentRepository.delete({ taskId: id, tenantId });

        // Then delete the task
        await this.taskRepository.delete({ id, tenantId });

        // Clear cache
        await this.cacheManager.del(`task-${id}`);
    }

    async getTasksByField(fieldId: string, tenantId: string): Promise<Task[]> {
        const cacheKey = `field-tasks-${fieldId}`;

        // Try cache first
        const cached = await this.cacheManager.get<Task[]>(cacheKey);
        if (cached) {
            return cached;
        }

        const tasks = await this.taskRepository.find({
            where: { fieldId, tenantId },
            relations: ['assignments', 'assignments.staff'],
            order: { createdAt: 'DESC' },
        });

        // Cache for 5 minutes
        await this.cacheManager.set(cacheKey, tasks, 300);

        return tasks;
    }

    async getTasksByStaff(staffId: string, tenantId: string): Promise<Task[]> {
        const cacheKey = `staff-tasks-${staffId}`;

        // Try cache first
        const cached = await this.cacheManager.get<Task[]>(cacheKey);
        if (cached) {
            return cached;
        }

        const tasks = await this.taskRepository
            .createQueryBuilder('task')
            .leftJoinAndSelect('task.assignments', 'assignment')
            .leftJoinAndSelect('assignment.staff', 'staff')
            .where('task.tenantId = :tenantId', { tenantId })
            .andWhere('assignment.staffId = :staffId', { staffId })
            .orderBy('task.dueDate', 'ASC')
            .addOrderBy('task.priority', 'DESC')
            .addOrderBy('task.createdAt', 'DESC')
            .getMany();

        // Cache for 5 minutes
        await this.cacheManager.set(cacheKey, tasks, 300);

        return tasks;
    }

    private validateStatusTransition(currentStatus: TaskStatus, newStatus: TaskStatus): void {
        const validTransitions: Record<TaskStatus, TaskStatus[]> = {
            [TaskStatus.OPEN]: [TaskStatus.IN_PROGRESS, TaskStatus.CANCELLED],
            [TaskStatus.IN_PROGRESS]: [TaskStatus.BLOCKED, TaskStatus.DONE, TaskStatus.CANCELLED],
            [TaskStatus.BLOCKED]: [TaskStatus.IN_PROGRESS, TaskStatus.CANCELLED],
            [TaskStatus.DONE]: [], // Cannot transition from DONE
            [TaskStatus.CANCELLED]: [], // Cannot transition from CANCELLED
        };

        if (!validTransitions[currentStatus].includes(newStatus)) {
            throw new BadRequestException(
                `Invalid status transition from ${currentStatus} to ${newStatus}`
            );
        }
    }
}