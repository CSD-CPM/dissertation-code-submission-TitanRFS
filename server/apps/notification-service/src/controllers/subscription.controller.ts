import {
    Controller,
    Get,
    Post,
    Body,
    Patch,
    Param,
    Delete,
    Query,
    ParseIntPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiBody, ApiBearerAuth } from '@nestjs/swagger';
import { SubscriptionService } from '../services/subscription.service';
import { CreateSubscription, UpdateSubscription } from '../schemas/subscription.schema';
import { SubscriptionStatus, NotificationChannel, SubscriptionPreferences } from '../entities/subscription.entity';

@ApiTags('subscriptions')
@ApiBearerAuth()
@Controller('subscriptions')
export class SubscriptionController {
    constructor(private readonly subscriptionService: SubscriptionService) { }

    @Post()
    @ApiOperation({ summary: 'Create new subscription' })
    @ApiResponse({ status: 201, description: 'Subscription created successfully' })
    @ApiResponse({ status: 409, description: 'Subscription already exists for this user' })
    create(@Body() createSubscriptionData: CreateSubscription) {
        return this.subscriptionService.create(createSubscriptionData);
    }

    @Get()
    @ApiOperation({ summary: 'Get all subscriptions with pagination and filters' })
    @ApiQuery({ name: 'page', required: false, type: Number })
    @ApiQuery({ name: 'limit', required: false, type: Number })
    @ApiQuery({ name: 'status', required: false, enum: SubscriptionStatus })
    @ApiQuery({ name: 'channel', required: false, enum: NotificationChannel })
    @ApiQuery({ name: 'categories', required: false, type: [String] })
    findAll(
        @Query('page', new ParseIntPipe({ optional: true })) page?: number,
        @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
        @Query('status') status?: SubscriptionStatus,
        @Query('channel') channel?: NotificationChannel,
        @Query('categories') categories?: string | string[],
    ) {
        const categoriesArray = categories ? (Array.isArray(categories) ? categories : [categories]) : undefined;
        return this.subscriptionService.findAll(page, limit, status, channel, categoriesArray);
    }

    @Get('stats')
    @ApiOperation({ summary: 'Get subscription statistics' })
    getStats() {
        return this.subscriptionService.getSubscriptionStats();
    }

    @Get('channel/:channel')
    @ApiOperation({ summary: 'Get subscribers for specific channel' })
    @ApiQuery({ name: 'categories', required: false, type: [String] })
    findSubscribersForChannel(
        @Param('channel') channel: NotificationChannel,
        @Query('categories') categories?: string | string[],
    ) {
        const categoriesArray = categories ? (Array.isArray(categories) ? categories : [categories]) : undefined;
        return this.subscriptionService.findSubscribersForChannel(channel, categoriesArray);
    }

    @Get('user/:userId')
    @ApiOperation({ summary: 'Get subscription by user ID' })
    @ApiResponse({ status: 200, description: 'Subscription found' })
    @ApiResponse({ status: 404, description: 'Subscription not found' })
    findByUserId(@Param('userId') userId: string) {
        return this.subscriptionService.findByUserId(userId);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Get subscription by ID' })
    @ApiResponse({ status: 200, description: 'Subscription found' })
    @ApiResponse({ status: 404, description: 'Subscription not found' })
    findOne(@Param('id') id: string) {
        return this.subscriptionService.findOne(id);
    }

    @Patch(':id')
    @ApiOperation({ summary: 'Update subscription' })
    @ApiResponse({ status: 200, description: 'Subscription updated successfully' })
    @ApiResponse({ status: 404, description: 'Subscription not found' })
    update(@Param('id') id: string, @Body() updateSubscriptionData: UpdateSubscription) {
        return this.subscriptionService.update(id, updateSubscriptionData);
    }

    @Patch('user/:userId')
    @ApiOperation({ summary: 'Update subscription by user ID' })
    @ApiResponse({ status: 200, description: 'Subscription updated successfully' })
    @ApiResponse({ status: 404, description: 'Subscription not found' })
    updateByUserId(@Param('userId') userId: string, @Body() updateSubscriptionData: UpdateSubscription) {
        return this.subscriptionService.updateByUserId(userId, updateSubscriptionData);
    }

    @Post('user/:userId/preferences')
    @ApiOperation({ summary: 'Update user notification preferences' })
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                preferences: {
                    type: 'array',
                    items: {
                        type: 'object',
                        properties: {
                            channel: { enum: Object.values(NotificationChannel) },
                            enabled: { type: 'boolean' },
                            frequency: { enum: ['immediate', 'daily', 'weekly', 'monthly'] },
                            quietHours: {
                                type: 'object',
                                properties: {
                                    enabled: { type: 'boolean' },
                                    startTime: { type: 'string' },
                                    endTime: { type: 'string' },
                                    timezone: { type: 'string' },
                                },
                            },
                        },
                    },
                },
            },
            required: ['preferences'],
        },
    })
    updatePreferences(
        @Param('userId') userId: string,
        @Body() body: {
            preferences: Array<{
                channel: NotificationChannel;
                enabled?: boolean;
                frequency?: 'immediate' | 'daily' | 'weekly' | 'monthly';
                quietHours?: {
                    enabled?: boolean;
                    startTime?: string;
                    endTime?: string;
                    timezone?: string;
                };
            }>
        },
    ) {
        // Convert partial preferences to full preferences with defaults
        const fullPreferences: SubscriptionPreferences[] = body.preferences.map(pref => ({
            channel: pref.channel,
            enabled: pref.enabled ?? true,
            frequency: (pref.frequency ?? 'immediate') as 'immediate' | 'daily' | 'weekly' | 'monthly',
            quietHours: pref.quietHours ? {
                enabled: pref.quietHours.enabled ?? false,
                startTime: pref.quietHours.startTime,
                endTime: pref.quietHours.endTime,
                timezone: pref.quietHours.timezone ?? 'UTC',
            } : undefined,
        }));

        return this.subscriptionService.updatePreferences(userId, fullPreferences as SubscriptionPreferences[]);
    }

    @Post('user/:userId/subscribe')
    @ApiOperation({ summary: 'Subscribe user to channel and categories' })
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                channel: { enum: Object.values(NotificationChannel) },
                categories: { type: 'array', items: { type: 'string' } },
            },
            required: ['channel'],
        },
    })
    subscribe(
        @Param('userId') userId: string,
        @Body() body: { channel: NotificationChannel; categories?: string[] },
    ) {
        return this.subscriptionService.subscribe(userId, body.channel, body.categories);
    }

    @Post('user/:userId/unsubscribe')
    @ApiOperation({ summary: 'Unsubscribe user from channel and/or categories' })
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                channel: { enum: Object.values(NotificationChannel) },
                categories: { type: 'array', items: { type: 'string' } },
            },
        },
    })
    unsubscribe(
        @Param('userId') userId: string,
        @Body() body: { channel?: NotificationChannel; categories?: string[] },
    ) {
        return this.subscriptionService.unsubscribe(userId, body.channel, body.categories);
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Delete subscription' })
    @ApiResponse({ status: 200, description: 'Subscription deleted successfully' })
    @ApiResponse({ status: 404, description: 'Subscription not found' })
    remove(@Param('id') id: string) {
        return this.subscriptionService.remove(id);
    }
}