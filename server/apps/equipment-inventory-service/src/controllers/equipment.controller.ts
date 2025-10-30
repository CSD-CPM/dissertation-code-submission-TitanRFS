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
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { EquipmentService } from '../services/equipment.service';
import { CreateEquipmentDto, UpdateEquipmentDto } from '../dto/equipment.dto';
import { EquipmentStatus, EquipmentType } from '../entities/equipment.entity';

@ApiTags('equipment')
@ApiBearerAuth()
@Controller('equipment')
export class EquipmentController {
    constructor(private readonly equipmentService: EquipmentService) { }

    @Post()
    @ApiOperation({ summary: 'Create new equipment' })
    @ApiResponse({ status: 201, description: 'Equipment created successfully' })
    @ApiResponse({ status: 409, description: 'Equipment with serial number already exists' })
    create(@Body() createEquipmentData: CreateEquipmentDto) {
        return this.equipmentService.create(createEquipmentData);
    }

    @Get()
    @ApiOperation({ summary: 'Get all equipment with pagination and filters' })
    @ApiQuery({ name: 'page', required: false, type: Number })
    @ApiQuery({ name: 'limit', required: false, type: Number })
    @ApiQuery({ name: 'type', required: false, enum: EquipmentType })
    @ApiQuery({ name: 'status', required: false, enum: EquipmentStatus })
    @ApiQuery({ name: 'manufacturer', required: false, type: String })
    @ApiQuery({ name: 'location', required: false, type: String })
    findAll(
        @Query('page', new ParseIntPipe({ optional: true })) page?: number,
        @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
        @Query('type') type?: EquipmentType,
        @Query('status') status?: EquipmentStatus,
        @Query('manufacturer') manufacturer?: string,
        @Query('location') location?: string,
    ) {
        return this.equipmentService.findAll(page, limit, type, status, manufacturer, location);
    }

    @Get('stats')
    @ApiOperation({ summary: 'Get equipment statistics' })
    getStats() {
        return this.equipmentService.getEquipmentStats();
    }

    @Get('service-due')
    @ApiOperation({ summary: 'Get equipment that needs service' })
    findServiceDue() {
        return this.equipmentService.findServiceDue();
    }

    @Get('type/:type')
    @ApiOperation({ summary: 'Get equipment by type' })
    findByType(@Param('type') type: EquipmentType) {
        return this.equipmentService.findByType(type);
    }

    @Get('status/:status')
    @ApiOperation({ summary: 'Get equipment by status' })
    findByStatus(@Param('status') status: EquipmentStatus) {
        return this.equipmentService.findByStatus(status);
    }

    @Get('serial/:serialNumber')
    @ApiOperation({ summary: 'Get equipment by serial number' })
    @ApiResponse({ status: 200, description: 'Equipment found' })
    @ApiResponse({ status: 404, description: 'Equipment not found' })
    findBySerialNumber(@Param('serialNumber') serialNumber: string) {
        return this.equipmentService.findBySerialNumber(serialNumber);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Get equipment by ID' })
    @ApiResponse({ status: 200, description: 'Equipment found' })
    @ApiResponse({ status: 404, description: 'Equipment not found' })
    findOne(@Param('id', ParseUUIDPipe) id: string) {
        return this.equipmentService.findOne(id);
    }

    @Patch(':id')
    @ApiOperation({ summary: 'Update equipment' })
    @ApiResponse({ status: 200, description: 'Equipment updated successfully' })
    @ApiResponse({ status: 404, description: 'Equipment not found' })
    @ApiResponse({ status: 409, description: 'Serial number already exists' })
    update(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() updateEquipmentData: UpdateEquipmentDto,
    ) {
        return this.equipmentService.update(id, updateEquipmentData);
    }

    @Patch(':id/operating-hours')
    @ApiOperation({ summary: 'Update equipment operating hours' })
    @ApiResponse({ status: 200, description: 'Operating hours updated successfully' })
    @ApiResponse({ status: 404, description: 'Equipment not found' })
    updateOperatingHours(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() body: { hours: number },
    ) {
        return this.equipmentService.updateOperatingHours(id, body.hours);
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Delete equipment' })
    @ApiResponse({ status: 200, description: 'Equipment deleted successfully' })
    @ApiResponse({ status: 404, description: 'Equipment not found' })
    remove(@Param('id', ParseUUIDPipe) id: string) {
        return this.equipmentService.remove(id);
    }
}