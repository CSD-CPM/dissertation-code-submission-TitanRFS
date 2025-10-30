import {
    Controller,
    Get,
    Post,
    Body,
    Param,
    Query,
    ParseIntPipe,
    ParseBoolPipe,
    HttpStatus,
    HttpException,
    Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiBody, ApiBearerAuth } from '@nestjs/swagger';
import { WeatherDataService, WeatherDataOptions } from '../services/weather-data.service';

class BulkWeatherRequest {
    fieldIds: string[];
    forceRefresh?: boolean;
    includeRawData?: boolean;
    maxAge?: number;
}

class PreloadWeatherRequest {
    tenantId: string;
}

@ApiTags('weather-data')
@ApiBearerAuth()
@Controller('weather-data')
export class WeatherDataController {
    private readonly logger = new Logger(WeatherDataController.name);

    constructor(private readonly weatherDataService: WeatherDataService) { }

    @Get('field/:fieldId')
    @ApiOperation({ summary: 'Get comprehensive weather data for a field with cache-first strategy' })
    @ApiQuery({ name: 'forceRefresh', required: false, description: 'Force refresh from API' })
    @ApiQuery({ name: 'includeRawData', required: false, description: 'Include raw API response data' })
    @ApiQuery({ name: 'maxAge', required: false, description: 'Maximum cache age in seconds' })
    @ApiResponse({ status: 200, description: 'Weather data retrieved successfully' })
    async getWeatherDataByField(
        @Param('fieldId') fieldId: string,
        @Query('forceRefresh', new ParseBoolPipe({ optional: true })) forceRefresh?: boolean,
        @Query('includeRawData', new ParseBoolPipe({ optional: true })) includeRawData?: boolean,
        @Query('maxAge', new ParseIntPipe({ optional: true })) maxAge?: number,
    ) {
        try {
            const options: WeatherDataOptions = {
                forceRefresh,
                includeRawData,
                maxAge,
            };

            const weatherData = await this.weatherDataService.getWeatherDataByField(fieldId, options);

            return {
                success: true,
                data: weatherData,
                message: 'Weather data retrieved successfully',
                cached: !forceRefresh,
            };
        } catch (error) {
            this.logger.error(`Failed to get weather data for field ${fieldId}:`, error);
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'WEATHER_DATA_FETCH_FAILED',
                },
                error.status || HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Get('coordinates')
    @ApiOperation({ summary: 'Get comprehensive weather data by coordinates with cache-first strategy' })
    @ApiQuery({ name: 'latitude', required: true, description: 'Latitude' })
    @ApiQuery({ name: 'longitude', required: true, description: 'Longitude' })
    @ApiQuery({ name: 'forceRefresh', required: false, description: 'Force refresh from API' })
    @ApiQuery({ name: 'includeRawData', required: false, description: 'Include raw API response data' })
    @ApiQuery({ name: 'maxAge', required: false, description: 'Maximum cache age in seconds' })
    @ApiResponse({ status: 200, description: 'Weather data retrieved successfully' })
    async getWeatherDataByCoordinates(
        @Query('latitude') latitude: number,
        @Query('longitude') longitude: number,
        @Query('forceRefresh', new ParseBoolPipe({ optional: true })) forceRefresh?: boolean,
        @Query('includeRawData', new ParseBoolPipe({ optional: true })) includeRawData?: boolean,
        @Query('maxAge', new ParseIntPipe({ optional: true })) maxAge?: number,
    ) {
        try {
            const options: WeatherDataOptions = {
                forceRefresh,
                includeRawData,
                maxAge,
            };

            const weatherData = await this.weatherDataService.getWeatherDataByCoordinates(
                latitude,
                longitude,
                options,
            );

            return {
                success: true,
                data: weatherData,
                message: 'Weather data retrieved successfully',
                cached: !forceRefresh,
            };
        } catch (error) {
            this.logger.error(`Failed to get weather data for coordinates ${latitude},${longitude}:`, error);
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'WEATHER_DATA_FETCH_FAILED',
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Get('forecast/hourly/:fieldId')
    @ApiOperation({ summary: 'Get detailed hourly forecast for a field' })
    @ApiQuery({ name: 'hours', required: false, description: 'Number of hours (default: 24)' })
    @ApiQuery({ name: 'forceRefresh', required: false, description: 'Force refresh from API' })
    @ApiResponse({ status: 200, description: 'Hourly forecast retrieved successfully' })
    async getHourlyForecast(
        @Param('fieldId') fieldId: string,
        @Query('hours', new ParseIntPipe({ optional: true })) hours: number = 24,
        @Query('forceRefresh', new ParseBoolPipe({ optional: true })) forceRefresh?: boolean,
    ) {
        try {
            const options: WeatherDataOptions = { forceRefresh };
            const hourlyForecast = await this.weatherDataService.getHourlyForecast(fieldId, hours, options);

            return {
                success: true,
                data: hourlyForecast,
                message: `Retrieved ${hourlyForecast.length} hours of forecast data`,
                cached: !forceRefresh,
            };
        } catch (error) {
            this.logger.error(`Failed to get hourly forecast for field ${fieldId}:`, error);
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'HOURLY_FORECAST_FETCH_FAILED',
                },
                error.status || HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Get('forecast/daily/:fieldId')
    @ApiOperation({ summary: 'Get detailed daily forecast for a field' })
    @ApiQuery({ name: 'days', required: false, description: 'Number of days (default: 7)' })
    @ApiQuery({ name: 'includeHourly', required: false, description: 'Include hourly data for each day' })
    @ApiQuery({ name: 'forceRefresh', required: false, description: 'Force refresh from API' })
    @ApiResponse({ status: 200, description: 'Daily forecast retrieved successfully' })
    async getDailyForecast(
        @Param('fieldId') fieldId: string,
        @Query('days', new ParseIntPipe({ optional: true })) days: number = 7,
        @Query('includeHourly', new ParseBoolPipe({ optional: true })) includeHourly: boolean = false,
        @Query('forceRefresh', new ParseBoolPipe({ optional: true })) forceRefresh?: boolean,
    ) {
        try {
            const options: WeatherDataOptions = { forceRefresh };
            const dailyForecast = await this.weatherDataService.getDailyForecast(
                fieldId,
                days,
                includeHourly,
                options,
            );

            return {
                success: true,
                data: dailyForecast,
                message: `Retrieved ${dailyForecast.length} days of forecast data`,
                cached: !forceRefresh,
            };
        } catch (error) {
            this.logger.error(`Failed to get daily forecast for field ${fieldId}:`, error);
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'DAILY_FORECAST_FETCH_FAILED',
                },
                error.status || HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Get('alerts/:fieldId')
    @ApiOperation({ summary: 'Get active weather alerts for a field' })
    @ApiQuery({ name: 'forceRefresh', required: false, description: 'Force refresh from API' })
    @ApiResponse({ status: 200, description: 'Weather alerts retrieved successfully' })
    async getWeatherAlerts(
        @Param('fieldId') fieldId: string,
        @Query('forceRefresh', new ParseBoolPipe({ optional: true })) forceRefresh?: boolean,
    ) {
        try {
            const options: WeatherDataOptions = { forceRefresh };
            const alerts = await this.weatherDataService.getWeatherAlerts(fieldId, options);

            return {
                success: true,
                data: alerts,
                message: `Retrieved ${alerts.length} active weather alerts`,
                cached: !forceRefresh,
            };
        } catch (error) {
            this.logger.error(`Failed to get weather alerts for field ${fieldId}:`, error);
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'WEATHER_ALERTS_FETCH_FAILED',
                },
                error.status || HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Post('bulk')
    @ApiOperation({ summary: 'Get weather data for multiple fields' })
    @ApiBody({ type: BulkWeatherRequest })
    @ApiResponse({ status: 200, description: 'Bulk weather data retrieved successfully' })
    async getBulkWeatherData(@Body() request: BulkWeatherRequest) {
        try {
            const options: WeatherDataOptions = {
                forceRefresh: request.forceRefresh,
                includeRawData: request.includeRawData,
                maxAge: request.maxAge,
            };

            const bulkData = await this.weatherDataService.getBulkWeatherData(request.fieldIds, options);

            const successCount = Object.keys(bulkData).length;
            const failureCount = request.fieldIds.length - successCount;

            return {
                success: true,
                data: bulkData,
                message: `Retrieved weather data for ${successCount} fields (${failureCount} failed)`,
                summary: {
                    requested: request.fieldIds.length,
                    successful: successCount,
                    failed: failureCount,
                },
            };
        } catch (error) {
            this.logger.error('Failed to get bulk weather data:', error);
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'BULK_WEATHER_DATA_FETCH_FAILED',
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Post('preload')
    @ApiOperation({ summary: 'Preload weather data for all fields in a tenant (background task)' })
    @ApiBody({ type: PreloadWeatherRequest })
    @ApiResponse({ status: 202, description: 'Weather data preload initiated' })
    async preloadWeatherData(@Body() request: PreloadWeatherRequest) {
        try {
            // Start preloading in the background
            this.weatherDataService.preloadWeatherData(request.tenantId).catch(error => {
                this.logger.error(`Background preload failed for tenant ${request.tenantId}:`, error);
            });

            return {
                success: true,
                message: 'Weather data preload initiated in background',
                tenantId: request.tenantId,
            };
        } catch (error) {
            this.logger.error(`Failed to initiate weather data preload for tenant ${request.tenantId}:`, error);
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'PRELOAD_INITIATION_FAILED',
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Post('cache/clear/:fieldId')
    @ApiOperation({ summary: 'Clear weather cache for a specific field' })
    @ApiResponse({ status: 200, description: 'Weather cache cleared successfully' })
    async clearWeatherCache(@Param('fieldId') fieldId: string) {
        try {
            await this.weatherDataService.clearWeatherCache(fieldId);

            return {
                success: true,
                message: `Weather cache cleared for field ${fieldId}`,
            };
        } catch (error) {
            this.logger.error(`Failed to clear weather cache for field ${fieldId}:`, error);
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'CACHE_CLEAR_FAILED',
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Get('cache/stats')
    @ApiOperation({ summary: 'Get weather cache statistics' })
    @ApiResponse({ status: 200, description: 'Cache statistics retrieved successfully' })
    async getCacheStats() {
        try {
            const stats = await this.weatherDataService.getCacheStats();

            return {
                success: true,
                data: stats,
                message: 'Cache statistics retrieved successfully',
            };
        } catch (error) {
            this.logger.error('Failed to get cache statistics:', error);
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'CACHE_STATS_FETCH_FAILED',
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }
}