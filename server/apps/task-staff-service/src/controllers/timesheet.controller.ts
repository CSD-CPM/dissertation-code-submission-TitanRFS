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
    Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { TimesheetService } from '../services/timesheet.service';
import {
    CreateTimesheetRequest,
    UpdateTimesheetRequest,
    TimesheetQuery,
    PaginatedResponse,
    Timesheet,
    CreateTimesheetRequestSchema,
    UpdateTimesheetRequestSchema,
    TimesheetQuerySchema,
} from '../schemas/task-staff.schemas';
import { PaginationQuery, PaginationQuerySchema } from '../schemas/common.schemas';
import { ZodValidationPipe } from '../utils/validation';

@ApiTags('Timesheets')
@ApiBearerAuth()
@Controller('timesheets')
export class TimesheetController {
    constructor(private readonly timesheetService: TimesheetService) { }

    @Post()
    @ApiOperation({ summary: 'Create a new timesheet entry' })
    @ApiResponse({ status: 201, description: 'Timesheet created successfully' })
    @ApiResponse({ status: 400, description: 'Invalid input data' })
    async createTimesheet(
        @Body(new ZodValidationPipe(CreateTimesheetRequestSchema)) createTimesheetDto: CreateTimesheetRequest,
        @Request() req: any,
    ): Promise<Timesheet> {
        return this.timesheetService.createTimesheet(createTimesheetDto, req.user.tenantId);
    }

    @Get()
    @ApiOperation({ summary: 'Get timesheets with filtering and pagination' })
    @ApiResponse({ status: 200, description: 'Timesheets retrieved successfully' })
    async findAllTimesheets(
        @Query(new ZodValidationPipe(TimesheetQuerySchema)) query: TimesheetQuery,
        @Query(new ZodValidationPipe(PaginationQuerySchema)) pagination: PaginationQuery,
        @Request() req: any,
    ): Promise<PaginatedResponse<Timesheet>> {
        return this.timesheetService.findAllTimesheets(req.user.tenantId, query, pagination);
    }

    @Get('staff/:staffId')
    @ApiOperation({ summary: 'Get timesheets by staff member' })
    @ApiResponse({ status: 200, description: 'Staff timesheets retrieved successfully' })
    async getStaffTimesheets(
        @Param('staffId') staffId: string,
        @Request() req: any,
        @Query('startDate') startDate?: string,
        @Query('endDate') endDate?: string,
    ): Promise<Timesheet[]> {
        const start = startDate ? new Date(startDate) : undefined;
        const end = endDate ? new Date(endDate) : undefined;
        return this.timesheetService.getStaffTimesheets(staffId, req.user.tenantId, start, end);
    }

    @Get('task/:taskId')
    @ApiOperation({ summary: 'Get timesheets by task' })
    @ApiResponse({ status: 200, description: 'Task timesheets retrieved successfully' })
    async getTaskTimesheets(
        @Param('taskId') taskId: string,
        @Request() req: any,
    ): Promise<Timesheet[]> {
        return this.timesheetService.getTaskTimesheets(taskId, req.user.tenantId);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Get timesheet by ID' })
    @ApiResponse({ status: 200, description: 'Timesheet retrieved successfully' })
    @ApiResponse({ status: 404, description: 'Timesheet not found' })
    async findTimesheetById(
        @Param('id') id: string,
        @Request() req: any,
    ): Promise<Timesheet> {
        return this.timesheetService.findTimesheetById(id, req.user.tenantId);
    }

    @Put(':id')
    @ApiOperation({ summary: 'Update timesheet' })
    @ApiResponse({ status: 200, description: 'Timesheet updated successfully' })
    @ApiResponse({ status: 404, description: 'Timesheet not found' })
    @ApiResponse({ status: 400, description: 'Invalid input data' })
    async updateTimesheet(
        @Param('id') id: string,
        @Body(new ZodValidationPipe(UpdateTimesheetRequestSchema)) updateTimesheetDto: UpdateTimesheetRequest,
        @Request() req: any,
    ): Promise<Timesheet> {
        return this.timesheetService.updateTimesheet(id, updateTimesheetDto, req.user.tenantId);
    }

    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({ summary: 'Delete timesheet' })
    @ApiResponse({ status: 204, description: 'Timesheet deleted successfully' })
    @ApiResponse({ status: 404, description: 'Timesheet not found' })
    async deleteTimesheet(
        @Param('id') id: string,
        @Request() req: any,
    ): Promise<void> {
        return this.timesheetService.deleteTimesheet(id, req.user.tenantId);
    }

    @Post(':id/submit')
    @ApiOperation({ summary: 'Submit timesheet for approval' })
    @ApiResponse({ status: 200, description: 'Timesheet submitted successfully' })
    @ApiResponse({ status: 404, description: 'Timesheet not found' })
    @ApiResponse({ status: 400, description: 'Timesheet cannot be submitted' })
    async submitTimesheet(
        @Param('id') id: string,
        @Request() req: any,
    ): Promise<Timesheet> {
        return this.timesheetService.submitTimesheet(id, req.user.tenantId);
    }

    @Post(':id/approve')
    @ApiOperation({ summary: 'Approve timesheet' })
    @ApiResponse({ status: 200, description: 'Timesheet approved successfully' })
    @ApiResponse({ status: 404, description: 'Timesheet not found' })
    @ApiResponse({ status: 400, description: 'Timesheet cannot be approved' })
    async approveTimesheet(
        @Param('id') id: string,
        @Request() req: any,
    ): Promise<Timesheet> {
        return this.timesheetService.approveTimesheet(id, req.user.tenantId, req.user.sub);
    }

    @Post(':id/reject')
    @ApiOperation({ summary: 'Reject timesheet' })
    @ApiResponse({ status: 200, description: 'Timesheet rejected successfully' })
    @ApiResponse({ status: 404, description: 'Timesheet not found' })
    @ApiResponse({ status: 400, description: 'Timesheet cannot be rejected' })
    async rejectTimesheet(
        @Param('id') id: string,
        @Request() req: any,
    ): Promise<Timesheet> {
        return this.timesheetService.rejectTimesheet(id, req.user.tenantId);
    }
}