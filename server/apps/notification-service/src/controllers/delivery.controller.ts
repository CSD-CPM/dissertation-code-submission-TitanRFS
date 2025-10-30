import {
    Controller,
    Post,
    Param,
    Query,
    ParseIntPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { NotificationDeliveryService } from '../services/notification-delivery.service';

@ApiTags('delivery')
@ApiBearerAuth()
@Controller('delivery')
export class DeliveryController {
    constructor(private readonly deliveryService: NotificationDeliveryService) { }

    @Post('process/:id')
    @ApiOperation({ summary: 'Process specific notification for delivery' })
    @ApiResponse({ status: 200, description: 'Notification processed successfully' })
    @ApiResponse({ status: 404, description: 'Notification not found' })
    processNotification(@Param('id') id: string) {
        return this.deliveryService.processNotification(id);
    }

    @Post('process-pending')
    @ApiOperation({ summary: 'Process pending notifications' })
    @ApiQuery({ name: 'limit', required: false, type: Number })
    @ApiResponse({ status: 200, description: 'Pending notifications processed' })
    processPending(@Query('limit', new ParseIntPipe({ optional: true })) limit?: number) {
        return this.deliveryService.processPendingNotifications(limit);
    }

    @Post('retry-failed')
    @ApiOperation({ summary: 'Retry failed notifications' })
    @ApiQuery({ name: 'limit', required: false, type: Number })
    @ApiResponse({ status: 200, description: 'Failed notifications retried' })
    retryFailed(@Query('limit', new ParseIntPipe({ optional: true })) limit?: number) {
        return this.deliveryService.retryFailedNotifications(limit);
    }
}