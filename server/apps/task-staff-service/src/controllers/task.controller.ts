import {
    Controller,
    Get,
    Post,
    Put,
    Delete,
    Body,
    Param,
    Query,
    HttpCode,
    HttpStatus,
    UseGuards,
    Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { TaskService } from '../services/task.service';
import { TaskAssignmentService } from '../services/task-assignment.service';
import {
    CreateTaskRequest,
    UpdateTaskRequest,
    TaskQuery,
    AssignTaskRequest,
    PaginatedResponse,
    Task,
    CreateTaskRequestSchema,
    UpdateTaskRequestSchema,
    TaskQuerySchema,
    AssignTaskRequestSchema,
} from '../schemas/task-staff.schemas';
import { PaginationQuery, PaginationQuerySchema } from '../schemas/common.schemas';
import { ZodValidationPipe } from '../utils/validation';

@ApiTags('Tasks')
@ApiBearerAuth()
@Controller('tasks')
export class TaskController {
    constructor(
        private readonly taskService: TaskService,
        private readonly taskAssignmentService: TaskAssignmentService,
    ) { }

    @Post()
    @ApiOperation({ summary: 'Create a new task' })
    @ApiResponse({ status: 201, description: 'Task created successfully' })
    @ApiResponse({ status: 400, description: 'Invalid input data' })
    async createTask(
        @Body(new ZodValidationPipe(CreateTaskRequestSchema)) createTaskDto: CreateTaskRequest,
        @Request() req: any,
    ): Promise<Task> {
        return this.taskService.createTask(createTaskDto, req.user.tenantId, req.user.sub);
    }

    @Get()
    @ApiOperation({ summary: 'Get all tasks with filtering and pagination' })
    @ApiResponse({ status: 200, description: 'Tasks retrieved successfully' })
    async findAllTasks(
        @Query(new ZodValidationPipe(TaskQuerySchema)) query: TaskQuery,
        @Query(new ZodValidationPipe(PaginationQuerySchema)) pagination: PaginationQuery,
        @Request() req: any,
    ): Promise<PaginatedResponse<Task>> {
        return this.taskService.findAllTasks(req.user.tenantId, query, pagination);
    }

    @Get('field/:fieldId')
    @ApiOperation({ summary: 'Get tasks by field ID' })
    @ApiResponse({ status: 200, description: 'Field tasks retrieved successfully' })
    async getTasksByField(
        @Param('fieldId') fieldId: string,
        @Request() req: any,
    ): Promise<Task[]> {
        return this.taskService.getTasksByField(fieldId, req.user.tenantId);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Get task by ID' })
    @ApiResponse({ status: 200, description: 'Task retrieved successfully' })
    @ApiResponse({ status: 404, description: 'Task not found' })
    async findTaskById(
        @Param('id') id: string,
        @Request() req: any,
    ): Promise<Task> {
        return this.taskService.findTaskById(id, req.user.tenantId);
    }

    @Put(':id')
    @ApiOperation({ summary: 'Update task' })
    @ApiResponse({ status: 200, description: 'Task updated successfully' })
    @ApiResponse({ status: 404, description: 'Task not found' })
    @ApiResponse({ status: 400, description: 'Invalid input data or status transition' })
    async updateTask(
        @Param('id') id: string,
        @Body(new ZodValidationPipe(UpdateTaskRequestSchema)) updateTaskDto: UpdateTaskRequest,
        @Request() req: any,
    ): Promise<Task> {
        return this.taskService.updateTask(id, updateTaskDto, req.user.tenantId);
    }

    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({ summary: 'Delete task' })
    @ApiResponse({ status: 204, description: 'Task deleted successfully (including all assignments)' })
    @ApiResponse({ status: 404, description: 'Task not found' })
    async deleteTask(
        @Param('id') id: string,
        @Request() req: any,
    ): Promise<void> {
        return this.taskService.deleteTask(id, req.user.tenantId);
    }

    @Post(':id/assign')
    @ApiOperation({ summary: 'Assign task to staff members' })
    @ApiResponse({ status: 200, description: 'Task assigned successfully' })
    @ApiResponse({ status: 404, description: 'Task not found' })
    @ApiResponse({ status: 400, description: 'Invalid staff assignments' })
    async assignTask(
        @Param('id') taskId: string,
        @Body(new ZodValidationPipe(AssignTaskRequestSchema)) assignTaskDto: AssignTaskRequest,
        @Request() req: any,
    ): Promise<void> {
        return this.taskAssignmentService.assignTask(
            taskId,
            assignTaskDto.staffIds,
            req.user.tenantId,
            req.user.sub,
            assignTaskDto.notes,
        );
    }

    @Delete(':id/assignments/:assignmentId')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({ summary: 'Remove task assignment' })
    @ApiResponse({ status: 204, description: 'Assignment removed successfully' })
    @ApiResponse({ status: 404, description: 'Assignment not found' })
    async removeAssignment(
        @Param('id') taskId: string,
        @Param('assignmentId') assignmentId: string,
        @Request() req: any,
    ): Promise<void> {
        return this.taskAssignmentService.removeAssignment(assignmentId, req.user.tenantId);
    }
}