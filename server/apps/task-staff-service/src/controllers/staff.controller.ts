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
import { StaffService } from '../services/staff.service';
import { TaskService } from '../services/task.service';
import {
    CreateStaffRequest,
    UpdateStaffRequest,
    StaffQuery,
    PaginatedResponse,
    Staff,
    Task,
    CreateStaffRequestSchema,
    UpdateStaffRequestSchema,
    StaffQuerySchema,
} from '../schemas/task-staff.schemas';
import { PaginationQuery, PaginationQuerySchema } from '../schemas/common.schemas';
import { ZodValidationPipe } from '../utils/validation';

@ApiTags('Staff')
@ApiBearerAuth()
@Controller('staff')
export class StaffController {
    constructor(
        private readonly staffService: StaffService,
        private readonly taskService: TaskService,
    ) { }

    @Post()
    @ApiOperation({ summary: 'Create a new staff member' })
    @ApiResponse({ status: 201, description: 'Staff member created successfully' })
    @ApiResponse({ status: 400, description: 'Invalid input data' })
    async createStaff(
        @Body(new ZodValidationPipe(CreateStaffRequestSchema)) createStaffDto: CreateStaffRequest,
        @Request() req: any,
    ): Promise<Staff> {
        return this.staffService.createStaff(createStaffDto, req.user.tenantId);
    }

    @Get()
    @ApiOperation({ summary: 'Get all staff members with filtering and pagination' })
    @ApiResponse({ status: 200, description: 'Staff members retrieved successfully' })
    async findAllStaff(
        @Query(new ZodValidationPipe(StaffQuerySchema)) query: StaffQuery,
        @Query(new ZodValidationPipe(PaginationQuerySchema)) pagination: PaginationQuery,
        @Request() req: any,
    ): Promise<PaginatedResponse<Staff>> {
        return this.staffService.findAllStaff(req.user.tenantId, query, pagination);
    }

    @Get('active')
    @ApiOperation({ summary: 'Get all active staff members' })
    @ApiResponse({ status: 200, description: 'Active staff members retrieved successfully' })
    async getActiveStaff(@Request() req: any): Promise<Staff[]> {
        return this.staffService.getActiveStaff(req.user.tenantId);
    }

    @Get(':id/tasks')
    @ApiOperation({ summary: 'Get tasks assigned to staff member' })
    @ApiResponse({ status: 200, description: 'Staff tasks retrieved successfully' })
    @ApiResponse({ status: 404, description: 'Staff member not found' })
    async getStaffTasks(
        @Param('id') id: string,
        @Request() req: any,
    ): Promise<Task[]> {
        // Verify staff exists
        await this.staffService.findStaffById(id, req.user.tenantId);
        return this.taskService.getTasksByStaff(id, req.user.tenantId);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Get staff member by ID' })
    @ApiResponse({ status: 200, description: 'Staff member retrieved successfully' })
    @ApiResponse({ status: 404, description: 'Staff member not found' })
    async findStaffById(
        @Param('id') id: string,
        @Request() req: any,
    ): Promise<Staff> {
        return this.staffService.findStaffById(id, req.user.tenantId);
    }

    @Put(':id')
    @ApiOperation({ summary: 'Update staff member' })
    @ApiResponse({ status: 200, description: 'Staff member updated successfully' })
    @ApiResponse({ status: 404, description: 'Staff member not found' })
    @ApiResponse({ status: 400, description: 'Invalid input data' })
    async updateStaff(
        @Param('id') id: string,
        @Body(new ZodValidationPipe(UpdateStaffRequestSchema)) updateStaffDto: UpdateStaffRequest,
        @Request() req: any,
    ): Promise<Staff> {
        return this.staffService.updateStaff(id, updateStaffDto, req.user.tenantId);
    }

    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({ summary: 'Delete staff member' })
    @ApiResponse({ status: 204, description: 'Staff member deleted successfully' })
    @ApiResponse({ status: 404, description: 'Staff member not found' })
    @ApiResponse({ status: 400, description: 'Cannot delete staff member with active assignments' })
    async deleteStaff(
        @Param('id') id: string,
        @Request() req: any,
    ): Promise<void> {
        return this.staffService.deleteStaff(id, req.user.tenantId);
    }
}