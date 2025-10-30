import {
    Controller,
    Get,
    Post,
    Body,
    Param,
    HttpStatus,
    HttpException,
    Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBody, ApiBearerAuth } from '@nestjs/swagger';
import { WeatherSchedulerService } from '../services/weather-scheduler.service';

class ManualUpdateRequest {
    tenantId?: string;
}

class SchedulerConfigRequest {
    enabled: boolean;
}

@ApiTags('weather-scheduler')
@ApiBearerAuth()
@Controller('weather-scheduler')
export class WeatherSchedulerController {
    private readonly logger = new Logger(WeatherSchedulerController.name);

    constructor(private readonly weatherSchedulerService: WeatherSchedulerService) { }

    @Get('status')
    @ApiOperation({ summary: 'Get weather scheduler status' })
    @ApiResponse({ status: 200, description: 'Scheduler status retrieved successfully' })
    async getSchedulerStatus() {
        try {
            const status = this.weatherSchedulerService.getSchedulerStatus();

            return {
                success: true,
                data: status,
                message: 'Scheduler status retrieved successfully',
            };
        } catch (error) {
            this.logger.error('Failed to get scheduler status:', error);
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'SCHEDULER_STATUS_FAILED',
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Post('config')
    @ApiOperation({ summary: 'Configure weather scheduler' })
    @ApiBody({ type: SchedulerConfigRequest })
    @ApiResponse({ status: 200, description: 'Scheduler configured successfully' })
    async configureScheduler(@Body() request: SchedulerConfigRequest) {
        try {
            this.weatherSchedulerService.setSchedulerEnabled(request.enabled);

            return {
                success: true,
                message: `Weather scheduler ${request.enabled ? 'enabled' : 'disabled'}`,
                enabled: request.enabled,
            };
        } catch (error) {
            this.logger.error('Failed to configure scheduler:', error);
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'SCHEDULER_CONFIG_FAILED',
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Post('trigger/manual-update')
    @ApiOperation({ summary: 'Manually trigger weather update for all fields' })
    @ApiBody({ type: ManualUpdateRequest, required: false })
    @ApiResponse({ status: 200, description: 'Manual weather update completed' })
    async triggerManualUpdate(@Body() request: ManualUpdateRequest = {}) {
        try {
            this.logger.log(`Manual weather update triggered${request.tenantId ? ` for tenant ${request.tenantId}` : ''}`);

            const result = await this.weatherSchedulerService.triggerManualWeatherUpdate(request.tenantId);

            return {
                success: true,
                data: result,
                message: `Manual weather update completed: ${result.updatedCount} successful, ${result.errorCount} failed`,
            };
        } catch (error) {
            this.logger.error('Failed to trigger manual weather update:', error);
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'MANUAL_UPDATE_FAILED',
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Post('trigger/current-weather')
    @ApiOperation({ summary: 'Manually trigger current weather update' })
    @ApiResponse({ status: 200, description: 'Current weather update triggered' })
    async triggerCurrentWeatherUpdate() {
        try {
            // Trigger the current weather update method directly
            await this.weatherSchedulerService.updateCurrentWeatherData();

            return {
                success: true,
                message: 'Current weather update completed',
            };
        } catch (error) {
            this.logger.error('Failed to trigger current weather update:', error);
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'CURRENT_WEATHER_UPDATE_FAILED',
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Post('trigger/forecast-update')
    @ApiOperation({ summary: 'Manually trigger forecast update' })
    @ApiResponse({ status: 200, description: 'Forecast update triggered' })
    async triggerForecastUpdate() {
        try {
            // Trigger the forecast update method directly
            await this.weatherSchedulerService.updateForecastData();

            return {
                success: true,
                message: 'Forecast update completed',
            };
        } catch (error) {
            this.logger.error('Failed to trigger forecast update:', error);
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'FORECAST_UPDATE_FAILED',
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Post('trigger/alerts-check')
    @ApiOperation({ summary: 'Manually trigger weather alerts check' })
    @ApiResponse({ status: 200, description: 'Weather alerts check triggered' })
    async triggerAlertsCheck() {
        try {
            // Trigger the alerts check method directly
            await this.weatherSchedulerService.checkWeatherAlerts();

            return {
                success: true,
                message: 'Weather alerts check completed',
            };
        } catch (error) {
            this.logger.error('Failed to trigger alerts check:', error);
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'ALERTS_CHECK_FAILED',
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Post('trigger/cleanup')
    @ApiOperation({ summary: 'Manually trigger cleanup of expired records' })
    @ApiResponse({ status: 200, description: 'Cleanup triggered' })
    async triggerCleanup() {
        try {
            // Trigger the cleanup method directly
            await this.weatherSchedulerService.cleanupExpiredRecords();

            return {
                success: true,
                message: 'Expired records cleanup completed',
            };
        } catch (error) {
            this.logger.error('Failed to trigger cleanup:', error);
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'CLEANUP_FAILED',
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Post('trigger/stats-generation')
    @ApiOperation({ summary: 'Manually trigger weather statistics generation' })
    @ApiResponse({ status: 200, description: 'Statistics generation triggered' })
    async triggerStatsGeneration() {
        try {
            // Trigger the stats generation method directly
            await this.weatherSchedulerService.generateWeatherStatistics();

            return {
                success: true,
                message: 'Weather statistics generation completed',
            };
        } catch (error) {
            this.logger.error('Failed to trigger stats generation:', error);
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'STATS_GENERATION_FAILED',
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }
}