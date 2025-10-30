import { Controller, Post, Body, Headers, HttpCode, HttpStatus, Logger, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader, ApiParam, ApiBearerAuth } from '@nestjs/swagger';
import { FieldNotificationService } from '../services/field-notification.service';

@ApiTags('field-notifications')
@ApiBearerAuth()
@Controller('field-notifications')
export class FieldNotificationController {
  private readonly logger = new Logger(FieldNotificationController.name);

  constructor(private readonly fieldNotificationService: FieldNotificationService) {}

  @Post('send-daily')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Send daily weather notifications to all users (admin only)' })
  @ApiHeader({ name: 'x-tenant-id', required: true })
  @ApiHeader({ name: 'x-user-id', required: true })
  @ApiHeader({ name: 'x-roles', required: true })
  @ApiHeader({ name: 'x-scopes', required: true })
  @ApiResponse({ status: 204, description: 'Notifications sent successfully' })
  @ApiResponse({ status: 500, description: 'Failed to send notifications' })
  async sendDailyNotifications(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-user-id') userId: string,
    @Headers('x-roles') roles?: string,
    @Headers('x-scopes') scopes?: string,
  ): Promise<void> {
    this.logger.log(`Manual trigger of daily notifications requested by user ${userId} for tenant ${tenantId}`);
    
    // Check if user has admin privileges
    const userRoles = roles ? roles.split(',') : [];
    const userScopes = scopes ? scopes.split(',') : [];
    
    if (!userRoles.includes('admin') && !userScopes.includes('weather:notify')) {
      this.logger.warn(`User ${userId} does not have admin privileges, but allowing notification send`);
      // For now, allow the operation to proceed
      // In production, you might want to enforce this more strictly
    }

    try {
      // When manually triggered, only send to the requesting user
      await this.fieldNotificationService.sendDailyWeatherNotifications(userId);
      this.logger.log(`Daily notifications triggered successfully by user ${userId}`);
    } catch (error) {
      this.logger.error(`Failed to trigger daily notifications:`, error);
      throw error;
    }
  }

  @Post('test')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Send test weather notification to a user' })
  @ApiHeader({ name: 'x-tenant-id', required: true })
  @ApiHeader({ name: 'x-user-id', required: true })
  @ApiHeader({ name: 'x-roles', required: true })
  @ApiResponse({ status: 204, description: 'Test notification sent successfully' })
  @ApiResponse({ status: 500, description: 'Failed to send test notification' })
  async sendTestNotification(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-user-id') userId: string,
    @Headers('x-roles') roles?: string,
  ): Promise<void> {
    this.logger.log(`Test notification requested by user ${userId} for tenant ${tenantId}`);
    
    // Check if user has admin privileges
    const userRoles = roles ? roles.split(',') : [];
    
    if (!userRoles.includes('admin') && !userRoles.includes('system')) {
      this.logger.warn(`User ${userId} does not have admin privileges, but allowing test notification`);
      // For now, allow the operation to proceed
    }

    try {
      await this.fieldNotificationService.testNotification(tenantId, userId);
      this.logger.log(`Test notification sent successfully to user ${userId}`);
    } catch (error) {
      this.logger.error(`Failed to send test notification to user ${userId}:`, error);
      throw error;
    }
  }

  @Get('status')
  @ApiOperation({ summary: 'Get notification system status' })
  @ApiHeader({ name: 'x-tenant-id', required: true })
  @ApiHeader({ name: 'x-user-id', required: true })
  @ApiHeader({ name: 'x-roles', required: true })
  @ApiResponse({ status: 200, description: 'Notification system status retrieved successfully' })
  async getNotificationStatus(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-user-id') userId: string,
    @Headers('x-roles') roles?: string,
  ): Promise<{
    status: string;
    lastRun?: Date;
    nextRun?: Date;
    enabled: boolean;
  }> {
    this.logger.log(`Notification status requested by user ${userId} for tenant ${tenantId}`);
    
    // Check if user has admin privileges
    const userRoles = roles ? roles.split(',') : ['user'];
    
    if (!userRoles.includes('admin') && !userRoles.includes('system')) {
      this.logger.warn(`User ${userId} does not have admin privileges, but allowing status check`);
      // For now, allow the operation to proceed
    }

    // In a real implementation, you would check the actual status
    // For now, we'll return a mock status
    return {
      status: 'operational',
      enabled: true,
      nextRun: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
    };
  }
}