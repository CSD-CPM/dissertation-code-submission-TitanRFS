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
import { ShiftService } from '../services/shift.service';
import {
    CreateShiftRequest,
    UpdateShiftRequest,
    PaginatedResponse,
    Shift,
    CreateShiftRequestSchema,
    UpdateShiftRequestSchema,
} from '../schemas/task-staff.schemas';
import { PaginationQuery, PaginationQuerySchema } from '../schemas/common.schemas';
import { ZodValidationPipe } from '../utils/validation';

@ApiTags('Shifts')
@ApiBearerAuth()
@Controller('shifts')
export class ShiftController {
    constructor(private readonly shiftService: ShiftService) { }

    @Post()
    @ApiOperation({ summary: 'Create a new shift' })
    @ApiResponse({ status: 201, description: 'Shift created successfully' })
    @ApiResponse({ status: 400, description: 'Invalid input data' })
    async createShift(
        @Body(new ZodValidationPipe(CreateShiftRequestSchema)) createShiftDto: CreateShiftRequest,
        @Request() req: any,
    ): Promise<Shift> {
        return this.shiftService.createShift(createShiftDto, req.user.tenantId, req.user.sub);
    }

    @Get()
    @ApiOperation({ summary: 'Get shifts with pagination' })
    @ApiResponse({ status: 200, description: 'Shifts retrieved successfully' })
    async findAllShifts(
        @Query(new ZodValidationPipe(PaginationQuerySchema)) pagination: PaginationQuery,
        @Request() req: any,
    ): Promise<PaginatedResponse<Shift>> {
        return this.shiftService.findAllShifts(req.user.tenantId, pagination);
    }

    @Get('staff/:staffId')
    @ApiOperation({ summary: 'Get shifts by staff member' })
    @ApiResponse({ status: 200, description: 'Staff shifts retrieved successfully' })
    async getStaffShifts(
        @Param('staffId') staffId: string,
        @Request() req: any,
        @Query('startDate') startDate?: string,
        @Query('endDate') endDate?: string,
    ): Promise<Shift[]> {
        const start = startDate ? new Date(startDate) : undefined;
        const end = endDate ? new Date(endDate) : undefined;
        return this.shiftService.getStaffShifts(staffId, req.user.tenantId, start, end);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Get shift by ID' })
    @ApiResponse({ status: 200, description: 'Shift retrieved successfully' })
    @ApiResponse({ status: 404, description: 'Shift not found' })
    async findShiftById(
        @Param('id') id: string,
        @Request() req: any,
    ): Promise<Shift> {
        return this.shiftService.findShiftById(id, req.user.tenantId);
    }

    @Put(':id')
    @ApiOperation({ summary: 'Update shift' })
    @ApiResponse({ status: 200, description: 'Shift updated successfully' })
    @ApiResponse({ status: 404, description: 'Shift not found' })
    @ApiResponse({ status: 400, description: 'Invalid input data' })
    async updateShift(
        @Param('id') id: string,
        @Body(new ZodValidationPipe(UpdateShiftRequestSchema)) updateShiftDto: UpdateShiftRequest,
        @Request() req: any,
    ): Promise<Shift> {
        return this.shiftService.updateShift(id, updateShiftDto, req.user.tenantId);
    }

    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({ summary: 'Delete shift' })
    @ApiResponse({ status: 204, description: 'Shift deleted successfully' })
    @ApiResponse({ status: 404, description: 'Shift not found' })
    async deleteShift(
        @Param('id') id: string,
        @Request() req: any,
    ): Promise<void> {
        return this.shiftService.deleteShift(id, req.user.tenantId);
    }

    @Post(':id/start')
    @ApiOperation({ summary: 'Start a shift' })
    @ApiResponse({ status: 200, description: 'Shift started successfully' })
    @ApiResponse({ status: 404, description: 'Shift not found' })
    @ApiResponse({ status: 400, description: 'Shift cannot be started' })
    async startShift(
        @Param('id') id: string,
        @Request() req: any,
    ): Promise<Shift> {
        return this.shiftService.startShift(id, req.user.tenantId);
    }

    @Post(':id/end')
    @ApiOperation({ summary: 'End a shift' })
    @ApiResponse({ status: 200, description: 'Shift ended successfully' })
    @ApiResponse({ status: 404, description: 'Shift not found' })
    @ApiResponse({ status: 400, description: 'Shift cannot be ended' })
    async endShift(
        @Param('id') id: string,
        @Request() req: any,
    ): Promise<Shift> {
        return this.shiftService.endShift(id, req.user.tenantId);
    }
}