import {
    Controller,
    Get,
    Post,
    Body,
    Patch,
    Param,
    Query,
    Delete,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiBody, ApiBearerAuth } from '@nestjs/swagger';
import { NotificationService } from '../services/notification.service';
import { CreateNotification, BulkNotification } from '../schemas/notification.schema';
import { NotificationStatus, NotificationPriority } from '../entities/notification.entity';

@ApiTags('notifications')
@ApiBearerAuth()
@Controller('notifications')
export class NotificationController {
    constructor(private readonly notificationService: NotificationService) { }

    @Post()
    @ApiOperation({ summary: 'Create new notification' })
    @ApiResponse({ status: 201, description: 'Notification created successfully' })
    @ApiResponse({ status: 404, description: 'Template not found' })
    create(@Body() createNotificationData: CreateNotification) {
        return this.notificationService.create(createNotificationData);
    }

    @Post('bulk')
    @ApiOperation({ summary: 'Create bulk notifications' })
    @ApiResponse({ status: 201, description: 'Bulk notifications created successfully' })
    createBulk(@Body() bulkNotificationData: BulkNotification) {
        return this.notificationService.createBulkNotifications(bulkNotificationData);
    }

    @Get()
    @ApiOperation({ summary: 'Get all notifications with pagination and filters' })
    @ApiQuery({ name: 'page', required: false, type: Number })
    @ApiQuery({ name: 'limit', required: false, type: Number })
    @ApiQuery({ name: 'userId', required: false, type: String })
    @ApiQuery({ name: 'channel', required: false, type: String })
    @ApiQuery({ name: 'status', required: false, enum: NotificationStatus })
    @ApiQuery({ name: 'priority', required: false, enum: NotificationPriority })
    @ApiQuery({ name: 'startDate', required: false, type: Date })
    @ApiQuery({ name: 'endDate', required: false, type: Date })
    findAll(
        @Query('page') pageParam?: string,
        @Query('limit') limitParam?: string,
        @Query('userId') userId?: string,
        @Query('channel') channel?: string,
        @Query('status') status?: NotificationStatus,
        @Query('priority') priority?: NotificationPriority,
        @Query('startDate') startDate?: string,
        @Query('endDate') endDate?: string,
    ) {
        // Parse numeric parameters manually with proper defaults
        const page = pageParam && !isNaN(Number(pageParam)) ? Number(pageParam) : undefined;
        const limit = limitParam && !isNaN(Number(limitParam)) ? Number(limitParam) : undefined;
        return this.notificationService.findAll(
            page,
            limit,
            userId,
            channel,
            status,
            priority,
            startDate ? new Date(startDate) : undefined,
            endDate ? new Date(endDate) : undefined,
        );
    }

    @Get('stats')
    @ApiOperation({ summary: 'Get notification statistics' })
    @ApiQuery({ name: 'userId', required: false, type: String })
    getStats(@Query('userId') userId?: string) {
        return this.notificationService.getNotificationStats(userId);
    }

    @Get('pending')
    @ApiOperation({ summary: 'Get pending notifications for processing' })
    @ApiQuery({ name: 'limit', required: false, type: Number })
    getPending(@Query('limit') limitParam?: string) {
        const limit = limitParam && !isNaN(Number(limitParam)) ? Number(limitParam) : undefined;
        return this.notificationService.getPendingNotifications(limit);
    }

    @Get('user/:userId')
    @ApiOperation({ summary: 'Get notifications by user ID' })
    @ApiQuery({ name: 'limit', required: false, type: Number })
    findByUserId(
        @Param('userId') userId: string,
        @Query('limit') limitParam?: string,
    ) {
        const limit = limitParam && !isNaN(Number(limitParam)) ? Number(limitParam) : undefined;
        return this.notificationService.findByUserId(userId, limit);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Get notification by ID' })
    @ApiResponse({ status: 200, description: 'Notification found' })
    @ApiResponse({ status: 404, description: 'Notification not found' })
    findOne(@Param('id') id: string) {
        return this.notificationService.findOne(id);
    }

    @Patch(':id/read')
    @ApiOperation({ summary: 'Mark notification as read' })
    @ApiResponse({ status: 200, description: 'Notification marked as read' })
    @ApiResponse({ status: 404, description: 'Notification not found' })
    markAsRead(@Param('id') id: string) {
        return this.notificationService.markAsRead(id);
    }

    @Patch('user/:userId/read-all')
    @ApiOperation({ summary: 'Mark all user notifications as read' })
    @ApiResponse({ status: 200, description: 'All notifications marked as read' })
    markAllAsRead(@Param('userId') userId: string) {
        return this.notificationService.markAllAsRead(userId);
    }

    @Patch('read-all')
    @ApiOperation({ summary: 'Mark all notifications as read for authenticated user' })
    @ApiResponse({ status: 200, description: 'All notifications marked as read' })
    markAllAsReadForCurrentUser() {
        // For now, we'll use a placeholder userId - this should be extracted from JWT token
        // TODO: Extract userId from JWT token in authorization middleware
        const userId = 'current-user'; // This should come from JWT
        return this.notificationService.markAllAsRead(userId);
    }

    @Patch(':id/status')
    @ApiOperation({ summary: 'Update notification status' })
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                status: { enum: Object.values(NotificationStatus) },
                errorMessage: { type: 'string' },
            },
            required: ['status'],
        },
    })
    @ApiResponse({ status: 200, description: 'Notification status updated' })
    @ApiResponse({ status: 404, description: 'Notification not found' })
    updateStatus(
        @Param('id') id: string,
        @Body() body: { status: NotificationStatus; errorMessage?: string },
    ) {
        return this.notificationService.updateStatus(id, body.status, body.errorMessage);
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Delete notification' })
    @ApiResponse({ status: 200, description: 'Notification deleted successfully' })
    @ApiResponse({ status: 404, description: 'Notification not found' })
    delete(@Param('id') id: string) {
        return this.notificationService.delete(id);
    }
}