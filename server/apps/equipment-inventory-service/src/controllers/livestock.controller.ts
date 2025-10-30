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
import { ApiBearerAuth, ApiBody, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { LivestockService } from '../services/livestock.service';
import { CreateLivestock, UpdateLivestock, BulkCreateLivestock } from '../schemas/livestock.schema';
import { CreateMilkProduction, UpdateMilkProduction } from '../schemas/milk-production.schema';
import { CreateFeedRation, UpdateFeedRation, CreateFeedingEvent, UpdateFeedingEvent } from '../schemas/feed.schema';
import { CreateFeedingSchedule, UpdateFeedingSchedule } from '../schemas/feeding-schedule.schema';
import { CreateLivestockGroup, UpdateLivestockGroup, GroupMemberUpdate, CreateGroupMilk } from '../schemas/group.schema';

@ApiTags('livestock')
@ApiBearerAuth()
@Controller('livestock')
export class LivestockController {
    constructor(private readonly livestockService: LivestockService) {}

    @Post()
    @ApiOperation({ summary: 'Create a livestock record' })
    @ApiResponse({ status: 201, description: 'Livestock created successfully' })
    create(@Body() data: CreateLivestock) {
        return this.livestockService.create(data);
    }

    @Get()
    @ApiOperation({ summary: 'List livestock with pagination and filters' })
    @ApiQuery({ name: 'page', required: false, type: Number })
    @ApiQuery({ name: 'limit', required: false, type: Number })
    @ApiQuery({ name: 'species', required: false, type: String })
    @ApiQuery({ name: 'status', required: false, type: String })
    @ApiQuery({ name: 'location', required: false, type: String })
    findAll(
        @Query('page', new ParseIntPipe({ optional: true })) page?: number,
        @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
        @Query('species') species?: string,
        @Query('status') status?: string,
        @Query('location') location?: string,
    ) {
        return this.livestockService.findAll(page, limit, species, status, location);
    }

    @Post('bulk')
    @ApiOperation({ summary: 'Bulk create livestock with generated tag IDs' })
    bulkCreate(@Body() body: BulkCreateLivestock) {
        return this.livestockService.bulkCreate(body);
    }

    @Post('cull')
    @ApiOperation({ summary: 'Cull multiple livestock animals' })
    cullMany(
        @Body() body: { ids: string[]; reason?: string; date?: string },
    ) {
        return this.livestockService.cullMany(body.ids, body.reason, body.date ? new Date(body.date) : undefined);
    }

    // Feed rations
    @Post('rations')
    @ApiOperation({ summary: 'Create a feed ration' })
    createRation(@Body() body: CreateFeedRation) {
        return this.livestockService.createRation(body);
    }

    @Get('rations')
    @ApiOperation({ summary: 'List feed rations' })
    listRations() {
        return this.livestockService.listRations();
    }

    @Patch('rations/:id')
    @ApiOperation({ summary: 'Update a feed ration' })
    updateRation(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() body: UpdateFeedRation,
    ) {
        return this.livestockService.updateRation(id, body);
    }

    @Delete('rations/:id')
    @ApiOperation({ summary: 'Delete a feed ration' })
    deleteRation(@Param('id', ParseUUIDPipe) id: string) {
        return this.livestockService.deleteRation(id);
    }

    // Feeding schedules
    @Post('feeding-schedules')
    @ApiOperation({ summary: 'Create a feeding schedule' })
    createFeedingSchedule(@Body() body: CreateFeedingSchedule) {
        return this.livestockService.createFeedingSchedule(body);
    }

    @Get('feeding-schedules')
    @ApiOperation({ summary: 'List feeding schedules' })
    listFeedingSchedules() {
        return this.livestockService.listFeedingSchedules();
    }

    @Patch('feeding-schedules/:id')
    @ApiOperation({ summary: 'Update a feeding schedule' })
    updateFeedingSchedule(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() body: UpdateFeedingSchedule,
    ) {
        return this.livestockService.updateFeedingSchedule(id, body);
    }

    @Delete('feeding-schedules/:id')
    @ApiOperation({ summary: 'Delete a feeding schedule' })
    deleteFeedingSchedule(@Param('id', ParseUUIDPipe) id: string) {
        return this.livestockService.deleteFeedingSchedule(id);
    }

    // Groups
    @Post('groups')
    @ApiOperation({ summary: 'Create a livestock group' })
    createGroup(@Body() body: CreateLivestockGroup) {
        return this.livestockService.createGroup(body);
    }

    @Get('groups')
    @ApiOperation({ summary: 'List livestock groups' })
    listGroups() {
        return this.livestockService.listGroups();
    }

    @Patch('groups/:id')
    @ApiOperation({ summary: 'Update livestock group' })
    updateGroup(@Param('id', ParseUUIDPipe) id: string, @Body() body: UpdateLivestockGroup) {
        return this.livestockService.updateGroup(id, body);
    }

    @Delete('groups/:id')
    @ApiOperation({ summary: 'Delete livestock group' })
    deleteGroup(@Param('id', ParseUUIDPipe) id: string) {
        return this.livestockService.deleteGroup(id);
    }

    @Post('groups/:id/members')
    @ApiOperation({ summary: 'Update group members (add/remove)' })
    updateGroupMembers(@Param('id', ParseUUIDPipe) id: string, @Body() body: GroupMemberUpdate) {
        return this.livestockService.updateGroupMembers(id, body);
    }

    @Post('groups/:id/milk')
    @ApiOperation({ summary: 'Record group milk production' })
    recordGroupMilk(@Param('id', ParseUUIDPipe) id: string, @Body() body: Omit<CreateGroupMilk, 'groupId'>) {
        return this.livestockService.recordGroupMilk({ ...body, groupId: id });
    }

    @Get('groups/:id/milk')
    @ApiOperation({ summary: 'List group milk production' })
    @ApiQuery({ name: 'page', required: false, type: Number })
    @ApiQuery({ name: 'limit', required: false, type: Number })
    listGroupMilk(
        @Param('id', ParseUUIDPipe) id: string,
        @Query('page', new ParseIntPipe({ optional: true })) page?: number,
        @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
    ) {
        return this.livestockService.listGroupMilk(id, page, limit);
    }

    // Individual livestock routes (must come after specific routes)
    @Get(':id')
    @ApiOperation({ summary: 'Get a livestock record by ID' })
    @ApiResponse({ status: 200, description: 'Livestock found' })
    @ApiResponse({ status: 404, description: 'Livestock not found' })
    findOne(@Param('id', ParseUUIDPipe) id: string) {
        return this.livestockService.findOne(id);
    }

    @Patch(':id')
    @ApiOperation({ summary: 'Update livestock' })
    update(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() data: UpdateLivestock,
    ) {
        return this.livestockService.update(id, data);
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Delete livestock' })
    remove(@Param('id', ParseUUIDPipe) id: string) {
        return this.livestockService.remove(id);
    }

    @Patch(':id/cull')
    @ApiOperation({ summary: 'Cull a livestock animal' })
    cullOne(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() body: { reason?: string; date?: string },
    ) {
        return this.livestockService.cullOne(id, body.reason, body.date ? new Date(body.date) : undefined);
    }

    // Milk production for individual livestock
    @Post(':id/milk')
    @ApiOperation({ summary: 'Record milk production for a livestock' })
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                date: { type: 'string', format: 'date' },
                quantityLiters: { type: 'number' },
                session: { enum: ['morning', 'noon', 'evening', 'other'] },
                fatPercentage: { type: 'number' },
                proteinPercentage: { type: 'number' },
                notes: { type: 'string' },
            },
            required: ['date', 'quantityLiters'],
        },
    })
    recordMilk(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() body: Omit<CreateMilkProduction, 'livestockId'>,
    ) {
        return this.livestockService.recordMilkProduction({ ...body, livestockId: id });
    }

    @Get(':id/milk')
    @ApiOperation({ summary: 'List milk production for a livestock' })
    @ApiQuery({ name: 'page', required: false, type: Number })
    @ApiQuery({ name: 'limit', required: false, type: Number })
    @ApiQuery({ name: 'fromDate', required: false, type: String })
    @ApiQuery({ name: 'toDate', required: false, type: String })
    listMilk(
        @Param('id', ParseUUIDPipe) id: string,
        @Query('page', new ParseIntPipe({ optional: true })) page?: number,
        @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
        @Query('fromDate') fromDate?: string,
        @Query('toDate') toDate?: string,
    ) {
        return this.livestockService.listMilkProduction(
            id,
            page,
            limit,
            fromDate ? new Date(fromDate) : undefined,
            toDate ? new Date(toDate) : undefined,
        );
    }

    @Get(':id/milk/stats')
    @ApiOperation({ summary: 'Get milk production stats for a livestock' })
    @ApiQuery({ name: 'days', required: false, type: Number })
    milkStats(
        @Param('id', ParseUUIDPipe) id: string,
        @Query('days', new ParseIntPipe({ optional: true })) days?: number,
    ) {
        return this.livestockService.getMilkProductionStats(id, days);
    }

    @Patch('milk/:milkId')
    @ApiOperation({ summary: 'Update a milk production record' })
    updateMilk(
        @Param('milkId', ParseUUIDPipe) milkId: string,
        @Body() body: UpdateMilkProduction,
    ) {
        return this.livestockService.updateMilkProduction(milkId, body);
    }

    @Delete('milk/:milkId')
    @ApiOperation({ summary: 'Delete a milk production record' })
    deleteMilk(@Param('milkId', ParseUUIDPipe) milkId: string) {
        return this.livestockService.deleteMilkProduction(milkId);
    }

    // Feeding events for individual livestock
    @Post(':id/feeding')
    @ApiOperation({ summary: 'Record a feeding event for a livestock' })
    recordFeeding(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() body: Omit<CreateFeedingEvent, 'livestockId'>,
    ) {
        return this.livestockService.recordFeeding({ ...body, livestockId: id });
    }

    @Get(':id/feeding')
    @ApiOperation({ summary: 'List feeding events for a livestock' })
    @ApiQuery({ name: 'page', required: false, type: Number })
    @ApiQuery({ name: 'limit', required: false, type: Number })
    @ApiQuery({ name: 'fromDate', required: false, type: String })
    @ApiQuery({ name: 'toDate', required: false, type: String })
    listFeeding(
        @Param('id', ParseUUIDPipe) id: string,
        @Query('page', new ParseIntPipe({ optional: true })) page?: number,
        @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
        @Query('fromDate') fromDate?: string,
        @Query('toDate') toDate?: string,
    ) {
        return this.livestockService.listFeeding(
            id,
            page,
            limit,
            fromDate ? new Date(fromDate) : undefined,
            toDate ? new Date(toDate) : undefined,
        );
    }

    @Patch('feeding/:feedingId')
    @ApiOperation({ summary: 'Update a feeding event' })
    updateFeeding(
        @Param('feedingId', ParseUUIDPipe) feedingId: string,
        @Body() body: UpdateFeedingEvent,
    ) {
        return this.livestockService.updateFeeding(feedingId, body);
    }

    @Delete('feeding/:feedingId')
    @ApiOperation({ summary: 'Delete a feeding event' })
    deleteFeeding(@Param('feedingId', ParseUUIDPipe) feedingId: string) {
        return this.livestockService.deleteFeeding(feedingId);
    }
}


