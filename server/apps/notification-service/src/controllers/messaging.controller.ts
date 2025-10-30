import {
    Controller,
    Post,
    Get,
    Body,
    Param,
    Query,
    HttpStatus,
    HttpException,
    Logger,
} from '@nestjs/common';
import { IsString, IsArray, IsOptional, IsEnum, IsObject, IsDateString } from 'class-validator';
import {
    ApiTags,
    ApiOperation,
    ApiResponse,
    ApiBody,
    ApiParam,
    ApiQuery,
    ApiBearerAuth
} from '@nestjs/swagger';
import { MessagingService, SendNotificationRequest, BulkNotificationRequest } from '../services/messaging.service';
import { NotificationPriority } from '../entities/notification.entity';

class SendNotificationDto {
    @IsString()
    userId: string;
    
    @IsString()
    templateId: string;
    
    @IsArray()
    @IsString({ each: true })
    channels: string[];
    
    @IsOptional()
    @IsObject()
    variables?: Record<string, any>;
    
    @IsOptional()
    @IsEnum(NotificationPriority)
    priority?: NotificationPriority;
    
    @IsOptional()
    @IsDateString()
    scheduledFor?: Date;
    
    @IsOptional()
    @IsObject()
    metadata?: Record<string, any>;
}

class BulkNotificationDto {
    userIds: string[];
    templateId: string;
    channels: string[];
    variables?: Record<string, any>;
    priority?: NotificationPriority;
    scheduledFor?: Date;
    metadata?: Record<string, any>;
}

@ApiTags('Messaging')
@ApiBearerAuth()
@Controller('messaging')
export class MessagingController {
    private readonly logger = new Logger(MessagingController.name);

    constructor(private messagingService: MessagingService) { }

    @Post('send')
    @ApiOperation({ 
        summary: 'Send notification to a single user',
        description: 'Send a notification to a specific user through one or more channels using a template'
    })
    @ApiResponse({ status: 201, description: 'Notification sent successfully' })
    @ApiResponse({ status: 400, description: 'Invalid request data' })
    @ApiResponse({ status: 404, description: 'Template or user not found' })
    @ApiResponse({ status: 500, description: 'Failed to send notification' })
    @ApiBody({
        description: 'Notification details',
        schema: {
            type: 'object',
            required: ['userId', 'templateId', 'channels'],
            properties: {
                userId: { type: 'string', description: 'Target user ID' },
                templateId: { type: 'string', description: 'Notification template ID' },
                channels: { 
                    type: 'array', 
                    items: { type: 'string' },
                    description: 'Delivery channels (email, sms, push)'
                },
                variables: { 
                    type: 'object', 
                    description: 'Template variables',
                    additionalProperties: true
                },
                priority: { 
                    type: 'string', 
                    enum: ['LOW', 'NORMAL', 'HIGH', 'URGENT'],
                    description: 'Notification priority'
                },
                scheduledFor: { 
                    type: 'string', 
                    format: 'date-time',
                    description: 'Schedule notification for specific time (optional)'
                },
                metadata: { 
                    type: 'object', 
                    description: 'Additional metadata',
                    additionalProperties: true
                }
            }
        }
    })
    async sendNotification(@Body() dto: SendNotificationDto) {
        try {
            this.logger.log(`Sending notification to user ${dto.userId} via channels: ${dto.channels.join(', ')}`);

            const result = await this.messagingService.sendNotification(dto);

            return {
                success: true,
                data: result,
                message: 'Notification sent successfully',
            };
        } catch (error) {
            this.logger.error('Failed to send notification:', error);
            throw new HttpException(
                {
                    success: false,
                    message: 'Failed to send notification',
                    error: error.message,
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Post('send-bulk')
    @ApiOperation({ 
        summary: 'Send bulk notifications to multiple users',
        description: 'Send the same notification to multiple users through specified channels'
    })
    @ApiResponse({ status: 201, description: 'Bulk notifications processed successfully' })
    @ApiResponse({ status: 400, description: 'Invalid request data' })
    @ApiResponse({ status: 404, description: 'Template not found' })
    @ApiResponse({ status: 500, description: 'Failed to process bulk notifications' })
    @ApiBody({
        description: 'Bulk notification details',
        schema: {
            type: 'object',
            required: ['userIds', 'templateId', 'channels'],
            properties: {
                userIds: { 
                    type: 'array', 
                    items: { type: 'string' },
                    description: 'Array of target user IDs'
                },
                templateId: { type: 'string', description: 'Notification template ID' },
                channels: { 
                    type: 'array', 
                    items: { type: 'string' },
                    description: 'Delivery channels (email, sms, push)'
                },
                variables: { 
                    type: 'object', 
                    description: 'Template variables (applied to all notifications)',
                    additionalProperties: true
                },
                priority: { 
                    type: 'string', 
                    enum: ['LOW', 'NORMAL', 'HIGH', 'URGENT'],
                    description: 'Notification priority'
                },
                scheduledFor: { 
                    type: 'string', 
                    format: 'date-time',
                    description: 'Schedule notifications for specific time (optional)'
                },
                metadata: { 
                    type: 'object', 
                    description: 'Additional metadata',
                    additionalProperties: true
                }
            }
        }
    })
    async sendBulkNotifications(@Body() dto: BulkNotificationDto) {
        try {
            this.logger.log(`Sending bulk notifications to ${dto.userIds.length} users via channels: ${dto.channels.join(', ')}`);

            const result = await this.messagingService.sendBulkNotifications(dto);

            const successCount = result.results.filter(r => r.success).length;
            const failureCount = result.results.length - successCount;

            return {
                success: true,
                data: result,
                message: `Bulk notification completed. ${successCount} successful, ${failureCount} failed`,
                summary: {
                    total: result.results.length,
                    successful: successCount,
                    failed: failureCount,
                },
            };
        } catch (error) {
            this.logger.error('Failed to send bulk notifications:', error);
            throw new HttpException(
                {
                    success: false,
                    message: 'Failed to send bulk notifications',
                    error: error.message,
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Get('status/:notificationId')
    @ApiOperation({ 
        summary: 'Get notification delivery status',
        description: 'Retrieve the delivery status of a specific notification across all channels'
    })
    @ApiParam({ name: 'notificationId', description: 'Notification ID to check status for' })
    @ApiResponse({ status: 200, description: 'Notification status retrieved successfully' })
    @ApiResponse({ status: 404, description: 'Notification not found' })
    @ApiResponse({ status: 500, description: 'Failed to retrieve notification status' })
    async getNotificationStatus(@Param('notificationId') notificationId: string) {
        try {
            const result = await this.messagingService.getNotificationStatus(notificationId);

            return {
                success: true,
                data: result,
                message: 'Notification status retrieved successfully',
            };
        } catch (error) {
            this.logger.error(`Failed to get notification status for ${notificationId}:`, error);

            if (error.message === 'Notification not found') {
                throw new HttpException(
                    {
                        success: false,
                        message: 'Notification not found',
                        error: error.message,
                    },
                    HttpStatus.NOT_FOUND,
                );
            }

            throw new HttpException(
                {
                    success: false,
                    message: 'Failed to get notification status',
                    error: error.message,
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Post('retry/:notificationId')
    @ApiOperation({ 
        summary: 'Retry failed notification',
        description: 'Retry delivery of a failed notification, optionally for specific channels only'
    })
    @ApiParam({ name: 'notificationId', description: 'Notification ID to retry' })
    @ApiResponse({ status: 201, description: 'Notification retry initiated successfully' })
    @ApiResponse({ status: 404, description: 'Notification not found' })
    @ApiResponse({ status: 400, description: 'Notification cannot be retried' })
    @ApiResponse({ status: 500, description: 'Failed to retry notification' })
    @ApiBody({
        required: false,
        description: 'Retry options',
        schema: {
            type: 'object',
            properties: {
                channels: {
                    type: 'array',
                    items: { type: 'string' },
                    description: 'Specific channels to retry (if not provided, all failed channels will be retried)'
                }
            }
        }
    })
    async retryNotification(
        @Param('notificationId') notificationId: string,
        @Body() body: { channels?: string[] } = {},
    ) {
        try {
            this.logger.log(`Retrying notification ${notificationId}${body.channels ? ` for channels: ${body.channels.join(', ')}` : ''}`);

            const result = await this.messagingService.retryFailedNotification(
                notificationId,
                body.channels,
            );

            return {
                success: true,
                data: result,
                message: result.success ? 'Notification retry successful' : 'Notification retry completed with failures',
            };
        } catch (error) {
            this.logger.error(`Failed to retry notification ${notificationId}:`, error);

            if (error.message === 'Notification not found') {
                throw new HttpException(
                    {
                        success: false,
                        message: 'Notification not found',
                        error: error.message,
                    },
                    HttpStatus.NOT_FOUND,
                );
            }

            throw new HttpException(
                {
                    success: false,
                    message: 'Failed to retry notification',
                    error: error.message,
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Get('providers')
    @ApiOperation({ 
        summary: 'Get registered notification providers',
        description: 'Retrieve information about all registered notification providers and their status'
    })
    @ApiResponse({ status: 200, description: 'Provider information retrieved successfully' })
    @ApiResponse({ status: 500, description: 'Failed to retrieve provider information' })
    async getProviders() {
        try {
            const registeredProviders = this.messagingService.getRegisteredProviders();
            const providerStatus = await this.messagingService.getProviderStatus();

            return {
                success: true,
                data: {
                    registered: registeredProviders,
                    status: providerStatus,
                },
                message: 'Provider information retrieved successfully',
            };
        } catch (error) {
            this.logger.error('Failed to get provider information:', error);
            throw new HttpException(
                {
                    success: false,
                    message: 'Failed to get provider information',
                    error: error.message,
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Get('providers/status')
    @ApiOperation({ 
        summary: 'Get notification provider status',
        description: 'Check the health and status of all notification providers'
    })
    @ApiResponse({ status: 200, description: 'Provider status retrieved successfully' })
    @ApiResponse({ status: 500, description: 'Failed to retrieve provider status' })
    async getProviderStatus() {
        try {
            const status = await this.messagingService.getProviderStatus();

            return {
                success: true,
                data: status,
                message: 'Provider status retrieved successfully',
            };
        } catch (error) {
            this.logger.error('Failed to get provider status:', error);
            throw new HttpException(
                {
                    success: false,
                    message: 'Failed to get provider status',
                    error: error.message,
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Post('test/:channel')
    @ApiOperation({ 
        summary: 'Test notification channel',
        description: 'Send a test notification through a specific channel to verify configuration'
    })
    @ApiParam({ 
        name: 'channel', 
        description: 'Channel to test (email, sms, push)',
        enum: ['email', 'sms', 'push']
    })
    @ApiResponse({ status: 201, description: 'Test notification sent successfully' })
    @ApiResponse({ status: 400, description: 'Invalid channel or test data' })
    @ApiResponse({ status: 500, description: 'Failed to send test notification' })
    @ApiBody({
        description: 'Test notification data',
        schema: {
            type: 'object',
            required: ['recipient', 'content'],
            properties: {
                recipient: { 
                    type: 'string', 
                    description: 'Test recipient (email, phone, or device token)'
                },
                subject: { 
                    type: 'string', 
                    description: 'Subject/title for the test notification (optional)'
                },
                content: { 
                    type: 'string', 
                    description: 'Test message content'
                },
                metadata: { 
                    type: 'object', 
                    description: 'Additional metadata for testing',
                    additionalProperties: true
                }
            }
        }
    })
    async testChannel(
        @Param('channel') channel: string,
        @Body() body: {
            recipient: string;
            subject?: string;
            content: string;
            metadata?: Record<string, any>;
        },
    ) {
        try {
            this.logger.log(`Testing ${channel} channel with recipient: ${body.recipient}`);

            const result = await this.messagingService.sendTestMessage(
                channel,
                body.recipient,
                body.subject,
                body.content
            );

            return {
                success: result.success,
                message: result.success 
                    ? `Test notification sent successfully via ${channel}` 
                    : `Failed to send test notification via ${channel}`,
                data: {
                    channel,
                    recipient: body.recipient,
                    messageId: result.messageId,
                    error: result.error,
                    metadata: result.metadata,
                },
            };
        } catch (error) {
            this.logger.error(`Failed to test ${channel} channel:`, error);
            throw new HttpException(
                {
                    success: false,
                    message: `Failed to test ${channel} channel`,
                    error: error.message,
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }
}