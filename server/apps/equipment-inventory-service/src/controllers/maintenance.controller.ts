import {
    Controller,
    Get,
    Post,
    Body,
    Patch,
    Param,
    Delete,
    Query,
    ParseUUIDPipe,
    ParseIntPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiBody, ApiBearerAuth } from '@nestjs/swagger';
import { MaintenanceService, CreateMaintenanceRecord, UpdateMaintenanceRecord } from '../services/maintenance.service';
import { MaintenanceType, MaintenanceStatus } from '../entities/maintenance-record.entity';

@ApiTags('maintenance')
@ApiBearerAuth()
@Controller('maintenance')
export class MaintenanceController {
    constructor(private readonly maintenanceService: MaintenanceService) { }

    @Post()
    @ApiOperation({ summary: 'Create maintenance record' })
    @ApiResponse({ status: 201, description: 'Maintenance record created successfully' })
    @ApiResponse({ status: 404, description: 'Equipment not found' })
    create(@Body() createMaintenanceData: CreateMaintenanceRecord) {
        return this.maintenanceService.create(createMaintenanceData);
    }

    @Get()
    @ApiOperation({ summary: 'Get all maintenance records with pagination and filters' })
    @ApiQuery({ name: 'page', required: false, type: Number })
    @ApiQuery({ name: 'limit', required: false, type: Number })
    @ApiQuery({ name: 'equipmentId', required: false, type: String })
    @ApiQuery({ name: 'type', required: false, enum: MaintenanceType })
    @ApiQuery({ name: 'status', required: false, enum: MaintenanceStatus })
    @ApiQuery({ name: 'startDate', required: false, type: Date })
    @ApiQuery({ name: 'endDate', required: false, type: Date })
    findAll(
        @Query('page', new ParseIntPipe({ optional: true })) page?: number,
        @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
        @Query('equipmentId') equipmentId?: string,
        @Query('type') type?: MaintenanceType,
        @Query('status') status?: MaintenanceStatus,
        @Query('startDate') startDate?: string,
        @Query('endDate') endDate?: string,
    ) {
        return this.maintenanceService.findAll(
            page,
            limit,
            equipmentId,
            type,
            status,
            startDate ? new Date(startDate) : undefined,
            endDate ? new Date(endDate) : undefined,
        );
    }

    @Get('stats')
    @ApiOperation({ summary: 'Get maintenance statistics' })
    @ApiQuery({ name: 'equipmentId', required: false, type: String })
    getStats(@Query('equipmentId') equipmentId?: string) {
        return this.maintenanceService.getMaintenanceStats(equipmentId);
    }

    @Get('overdue')
    @ApiOperation({ summary: 'Get overdue maintenance records' })
    findOverdue() {
        return this.maintenanceService.findOverdue();
    }

    @Get('upcoming')
    @ApiOperation({ summary: 'Get upcoming maintenance records' })
    @ApiQuery({ name: 'days', required: false, type: Number })
    findUpcoming(@Query('days', new ParseIntPipe({ optional: true })) days?: number) {
        return this.maintenanceService.findUpcoming(days);
    }

    @Get('equipment/:equipmentId')
    @ApiOperation({ summary: 'Get maintenance records by equipment ID' })
    findByEquipment(@Param('equipmentId', ParseUUIDPipe) equipmentId: string) {
        return this.maintenanceService.findByEquipment(equipmentId);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Get maintenance record by ID' })
    @ApiResponse({ status: 200, description: 'Maintenance record found' })
    @ApiResponse({ status: 404, description: 'Maintenance record not found' })
    findOne(@Param('id', ParseUUIDPipe) id: string) {
        return this.maintenanceService.findOne(id);
    }

    @Patch(':id')
    @ApiOperation({ summary: 'Update maintenance record' })
    @ApiResponse({ status: 200, description: 'Maintenance record updated successfully' })
    @ApiResponse({ status: 404, description: 'Maintenance record not found' })
    update(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() updateMaintenanceData: UpdateMaintenanceRecord,
    ) {
        return this.maintenanceService.update(id, updateMaintenanceData);
    }

    @Post(':id/start')
    @ApiOperation({ summary: 'Start maintenance' })
    @ApiResponse({ status: 200, description: 'Maintenance started successfully' })
    @ApiResponse({ status: 404, description: 'Maintenance record not found' })
    @ApiResponse({ status: 409, description: 'Only scheduled maintenance can be started' })
    startMaintenance(@Param('id', ParseUUIDPipe) id: string) {
        return this.maintenanceService.startMaintenance(id);
    }

    @Post(':id/complete')
    @ApiOperation({ summary: 'Complete maintenance' })
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                workPerformed: { type: 'string' },
                partsUsed: { type: 'array', items: { type: 'string' } },
                cost: { type: 'number' },
                notes: { type: 'string' },
                nextServiceDue: { type: 'string', format: 'date' },
            },
        },
    })
    @ApiResponse({ status: 200, description: 'Maintenance completed successfully' })
    @ApiResponse({ status: 404, description: 'Maintenance record not found' })
    @ApiResponse({ status: 409, description: 'Only maintenance in progress can be completed' })
    completeMaintenance(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() completionData: {
            workPerformed?: string;
            partsUsed?: string[];
            cost?: number;
            notes?: string;
            nextServiceDue?: Date;
        },
    ) {
        return this.maintenanceService.completeMaintenance(id, completionData);
    }

    @Post(':id/cancel')
    @ApiOperation({ summary: 'Cancel maintenance' })
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                reason: { type: 'string' },
            },
        },
    })
    @ApiResponse({ status: 200, description: 'Maintenance cancelled successfully' })
    @ApiResponse({ status: 404, description: 'Maintenance record not found' })
    @ApiResponse({ status: 409, description: 'Cannot cancel completed maintenance' })
    cancelMaintenance(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() body: { reason?: string },
    ) {
        return this.maintenanceService.cancelMaintenance(id, body.reason);
    }

    @Post('schedule-preventive/:equipmentId')
    @ApiOperation({ summary: 'Schedule preventive maintenance for equipment' })
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                intervalDays: { type: 'number', minimum: 1 },
                maintenanceType: { enum: Object.values(MaintenanceType) },
            },
            required: ['intervalDays'],
        },
    })
    @ApiResponse({ status: 201, description: 'Preventive maintenance scheduled successfully' })
    @ApiResponse({ status: 404, description: 'Equipment not found' })
    schedulePreventive(
        @Param('equipmentId', ParseUUIDPipe) equipmentId: string,
        @Body() body: { intervalDays: number; maintenanceType?: MaintenanceType },
    ) {
        return this.maintenanceService.schedulePreventiveMaintenance(
            equipmentId,
            body.intervalDays,
            body.maintenanceType,
        );
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Delete maintenance record' })
    @ApiResponse({ status: 200, description: 'Maintenance record deleted successfully' })
    @ApiResponse({ status: 404, description: 'Maintenance record not found' })
    @ApiResponse({ status: 409, description: 'Cannot delete maintenance in progress' })
    remove(@Param('id', ParseUUIDPipe) id: string) {
        return this.maintenanceService.remove(id);
    }
}