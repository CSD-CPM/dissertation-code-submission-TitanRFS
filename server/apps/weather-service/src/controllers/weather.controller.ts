import {
    Controller,
    Get,
    Post,
    Body,
    Param,
    Query,
    ParseIntPipe,
    HttpStatus,
    HttpException,
    Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { WeatherRecordService } from '../services/weather-record.service';
import { WeatherProviderService } from '../services/weather-provider.service';
import { LocationLinkService } from '../services/location-link.service';
import { WeatherDataType, WeatherProvider } from '../entities/weather-record.entity';
import { WeatherQuery, ForecastQuery, HistoricalQuery } from '../schemas/weather-record.schema';

@ApiTags('weather')
@ApiBearerAuth()
@Controller('weather')
export class WeatherController {
    private readonly logger = new Logger(WeatherController.name);

    constructor(
        private readonly weatherRecordService: WeatherRecordService,
        private readonly weatherProviderService: WeatherProviderService,
        private readonly locationLinkService: LocationLinkService,
    ) { }

    /**
     * Convert wind direction from degrees to compass direction
     */
    private getWindDirection(degrees: number): string {
        const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
        return directions[Math.round(degrees / 22.5) % 16];
    }

    @Get('current')
    @ApiOperation({ summary: 'Get current weather for default location' })
    @ApiResponse({ status: 200, description: 'Current weather retrieved successfully' })
    async getCurrentWeatherDefault(
        @Query('latitude') latitude?: number,
        @Query('longitude') longitude?: number,
    ) {
        try {
            // Use provided coordinates or default coordinates (e.g., farm headquarters)
            const defaultLat = latitude || parseFloat(process.env.DEFAULT_LATITUDE || '40.7128'); // Default to NYC
            const defaultLng = longitude || parseFloat(process.env.DEFAULT_LONGITUDE || '-74.0060');

            this.logger.log(`Fetching current weather for coordinates ${defaultLat},${defaultLng}`);

            // Try to find existing weather data near these coordinates
            const existingWeather = await this.weatherRecordService.findByCoordinates(
                defaultLat,
                defaultLng,
                WeatherDataType.CURRENT,
                5, // 5km radius
            );

            if (existingWeather.length > 0) {
                const weather = existingWeather[0];
                
                // Format response to match frontend expectations
                return {
                    current: {
                        temperature: weather.temperature?.current || 0,
                        humidity: weather.humidity || 0,
                        windSpeed: weather.wind?.speed || 0,
                        windDirection: weather.wind?.direction ? this.getWindDirection(weather.wind.direction) : 'N',
                        pressure: weather.pressure || 0,
                        condition: weather.condition?.description || 'clear',
                        icon: weather.condition?.icon || 'clear',
                    },
                    forecast: [],
                    alerts: weather.alerts || [],
                };
            }

            // Fetch from API if no cached data
            const weatherData = await this.weatherProviderService.getCurrentWeather(
                `default_${defaultLat}_${defaultLng}`,
                defaultLat,
                defaultLng,
            );

            if (weatherData) {
                const currentWeather = await this.weatherRecordService.create(weatherData);
                
                // Format response to match frontend expectations
                return {
                    current: {
                        temperature: currentWeather.temperature?.current || 0,
                        humidity: currentWeather.humidity || 0,
                        windSpeed: currentWeather.wind?.speed || 0,
                        windDirection: currentWeather.wind?.direction ? this.getWindDirection(currentWeather.wind.direction) : 'N',
                        pressure: currentWeather.pressure || 0,
                        condition: currentWeather.condition?.description || 'clear',
                        icon: currentWeather.condition?.icon || 'clear',
                    },
                    forecast: [],
                    alerts: currentWeather.alerts || [],
                };
            }

            // Return empty data if no weather available
            return {
                current: {
                    temperature: 0,
                    humidity: 0,
                    windSpeed: 0,
                    windDirection: 'N',
                    pressure: 0,
                    condition: 'unknown',
                    icon: 'unknown',
                },
                forecast: [],
                alerts: [],
            };
        } catch (error) {
            this.logger.error(`Failed to get default current weather:`, error);
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'WEATHER_FETCH_FAILED',
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Get('current/:fieldId')
    @ApiOperation({ summary: 'Get current weather for a field' })
    @ApiResponse({ status: 200, description: 'Current weather retrieved successfully' })
    async getCurrentWeatherByField(@Param('fieldId') fieldId: string) {
        try {
            // Get location link for the field
            const locationLink = await this.locationLinkService.findByFieldId(fieldId);

            // Try to get cached weather data first
            let currentWeather = await this.weatherRecordService.findCurrentWeather(locationLink._id.toString());

            // If no cached data or expired, fetch from API
            if (!currentWeather) {
                this.logger.log(`Fetching current weather from API for field ${fieldId}`);

                const weatherData = await this.weatherProviderService.getCurrentWeather(
                    locationLink._id.toString(),
                    locationLink.latitude,
                    locationLink.longitude,
                );

                if (weatherData) {
                    currentWeather = await this.weatherRecordService.create(weatherData);
                    await this.locationLinkService.updateWeatherTimestamp(locationLink._id.toString());
                }
            }

            return {
                success: true,
                data: currentWeather,
                message: currentWeather ? 'Current weather retrieved successfully' : 'No weather data available',
            };
        } catch (error) {
            this.logger.error(`Failed to get current weather for field ${fieldId}:`, error);
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'WEATHER_FETCH_FAILED',
                },
                error.status || HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Get('current')
    @ApiOperation({ summary: 'Get current weather by coordinates' })
    @ApiQuery({ name: 'latitude', required: true, description: 'Latitude' })
    @ApiQuery({ name: 'longitude', required: true, description: 'Longitude' })
    async getCurrentWeatherByCoordinates(
        @Query('latitude') latitude: number,
        @Query('longitude') longitude: number,
    ) {
        try {
            // Try to find existing weather data near these coordinates
            const existingWeather = await this.weatherRecordService.findByCoordinates(
                latitude,
                longitude,
                WeatherDataType.CURRENT,
                5, // 5km radius
            );

            if (existingWeather.length > 0) {
                return {
                    success: true,
                    data: existingWeather[0],
                    message: 'Current weather retrieved from cache',
                };
            }

            // Fetch from API
            this.logger.log(`Fetching current weather from API for coordinates ${latitude},${longitude}`);

            const weatherData = await this.weatherProviderService.getCurrentWeather(
                `coord_${latitude}_${longitude}`,
                latitude,
                longitude,
            );

            let currentWeather = null;
            if (weatherData) {
                currentWeather = await this.weatherRecordService.create(weatherData);
            }

            return {
                success: true,
                data: currentWeather,
                message: currentWeather ? 'Current weather retrieved successfully' : 'No weather data available',
            };
        } catch (error) {
            this.logger.error(`Failed to get current weather for coordinates ${latitude},${longitude}:`, error);
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'WEATHER_FETCH_FAILED',
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Get('forecast/:fieldId')
    @ApiOperation({ summary: 'Get weather forecast for a field' })
    @ApiQuery({ name: 'days', required: false, description: 'Number of forecast days (1-16)' })
    async getForecastByField(
        @Param('fieldId') fieldId: string,
        @Query('days', new ParseIntPipe({ optional: true })) days: number = 5,
    ) {
        try {
            // Get location link for the field
            const locationLink = await this.locationLinkService.findByFieldId(fieldId);

            // Try to get cached forecast data first
            let forecast = await this.weatherRecordService.findForecast(locationLink._id.toString(), days);

            // If no cached data or insufficient data, fetch from API
            if (forecast.length === 0) {
                this.logger.log(`Fetching forecast from API for field ${fieldId}`);

                const forecastData = await this.weatherProviderService.getForecast(
                    locationLink._id.toString(),
                    locationLink.latitude,
                    locationLink.longitude,
                    days,
                );

                if (forecastData.length > 0) {
                    forecast = await this.weatherRecordService.bulkCreate(forecastData);
                    await this.locationLinkService.updateWeatherTimestamp(locationLink._id.toString());
                }
            }

            return {
                success: true,
                data: forecast,
                message: `Retrieved ${forecast.length} forecast records`,
            };
        } catch (error) {
            this.logger.error(`Failed to get forecast for field ${fieldId}:`, error);
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'FORECAST_FETCH_FAILED',
                },
                error.status || HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Get('forecast')
    @ApiOperation({ summary: 'Get weather forecast by coordinates' })
    @ApiQuery({ name: 'latitude', required: true, description: 'Latitude' })
    @ApiQuery({ name: 'longitude', required: true, description: 'Longitude' })
    @ApiQuery({ name: 'days', required: false, description: 'Number of forecast days (1-16)' })
    async getForecastByCoordinates(@Query() query: ForecastQuery) {
        try {
            const { latitude, longitude, days } = query;

            // Try to find existing forecast data near these coordinates
            const existingForecast = await this.weatherRecordService.findByCoordinates(
                latitude,
                longitude,
                WeatherDataType.FORECAST,
                5, // 5km radius
            );

            if (existingForecast.length >= days) {
                return {
                    success: true,
                    data: existingForecast.slice(0, days * 8), // Approximate hourly data
                    message: 'Forecast retrieved from cache',
                };
            }

            // Fetch from API
            this.logger.log(`Fetching forecast from API for coordinates ${latitude},${longitude}`);

            const forecastData = await this.weatherProviderService.getForecast(
                `coord_${latitude}_${longitude}`,
                latitude,
                longitude,
                days,
            );

            let forecast = [];
            if (forecastData.length > 0) {
                forecast = await this.weatherRecordService.bulkCreate(forecastData);
            }

            return {
                success: true,
                data: forecast,
                message: `Retrieved ${forecast.length} forecast records`,
            };
        } catch (error) {
            this.logger.error(`Failed to get forecast for coordinates ${query.latitude},${query.longitude}:`, error);
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'FORECAST_FETCH_FAILED',
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Get('alerts/:fieldId')
    @ApiOperation({ summary: 'Get weather alerts for a field' })
    async getAlertsByField(@Param('fieldId') fieldId: string) {
        try {
            // Get location link for the field
            const locationLink = await this.locationLinkService.findByFieldId(fieldId);

            // Try to get cached alerts first
            let alerts = await this.weatherRecordService.findActiveAlerts(locationLink._id.toString());

            // If no cached alerts, fetch from API
            if (alerts.length === 0) {
                this.logger.log(`Fetching alerts from API for field ${fieldId}`);

                const alertData = await this.weatherProviderService.getAlerts(
                    locationLink._id.toString(),
                    locationLink.latitude,
                    locationLink.longitude,
                );

                if (alertData) {
                    const createdAlert = await this.weatherRecordService.create(alertData);
                    alerts = [createdAlert];
                    await this.locationLinkService.updateWeatherTimestamp(locationLink._id.toString());
                }
            }

            return {
                success: true,
                data: alerts,
                message: `Retrieved ${alerts.length} active alerts`,
            };
        } catch (error) {
            this.logger.error(`Failed to get alerts for field ${fieldId}:`, error);
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'ALERTS_FETCH_FAILED',
                },
                error.status || HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Get('historical/:fieldId')
    @ApiOperation({ summary: 'Get historical weather for a field' })
    @ApiQuery({ name: 'startDate', required: true, description: 'Start date (ISO string)' })
    @ApiQuery({ name: 'endDate', required: true, description: 'End date (ISO string)' })
    async getHistoricalByField(
        @Param('fieldId') fieldId: string,
        @Query('startDate') startDate: string,
        @Query('endDate') endDate: string,
    ) {
        try {
            // Get location link for the field
            const locationLink = await this.locationLinkService.findByFieldId(fieldId);

            const start = new Date(startDate);
            const end = new Date(endDate);

            // Get historical data from database
            const historical = await this.weatherRecordService.findHistorical(
                locationLink._id.toString(),
                start,
                end,
            );

            return {
                success: true,
                data: historical,
                message: `Retrieved ${historical.length} historical records`,
            };
        } catch (error) {
            this.logger.error(`Failed to get historical weather for field ${fieldId}:`, error);
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'HISTORICAL_FETCH_FAILED',
                },
                error.status || HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Get('records')
    @ApiOperation({ summary: 'Get weather records with filters' })
    @ApiQuery({ name: 'page', required: false, description: 'Page number' })
    @ApiQuery({ name: 'limit', required: false, description: 'Items per page' })
    @ApiQuery({ name: 'dataType', required: false, description: 'Weather data type' })
    @ApiQuery({ name: 'provider', required: false, description: 'Weather provider' })
    @ApiQuery({ name: 'locationId', required: false, description: 'Location ID' })
    async getWeatherRecords(
        @Query('page', new ParseIntPipe({ optional: true })) page: number = 1,
        @Query('limit', new ParseIntPipe({ optional: true })) limit: number = 10,
        @Query('dataType') dataType?: WeatherDataType,
        @Query('provider') provider?: WeatherProvider,
        @Query('locationId') locationId?: string,
    ) {
        try {
            const result = await this.weatherRecordService.findAll(
                page,
                limit,
                dataType,
                provider,
                locationId,
            );

            return {
                success: true,
                data: result.data,
                pagination: {
                    page: result.page,
                    limit: result.limit,
                    total: result.total,
                    pages: Math.ceil(result.total / result.limit),
                },
                message: 'Weather records retrieved successfully',
            };
        } catch (error) {
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'RECORDS_FETCH_FAILED',
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Get('stats')
    @ApiOperation({ summary: 'Get weather service statistics' })
    async getWeatherStats() {
        try {
            const stats = await this.weatherRecordService.getWeatherStats();

            return {
                success: true,
                data: stats,
                message: 'Weather statistics retrieved successfully',
            };
        } catch (error) {
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'STATS_FETCH_FAILED',
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Post('cleanup')
    @ApiOperation({ summary: 'Clean up expired weather records' })
    async cleanupExpiredRecords() {
        try {
            const result = await this.weatherRecordService.removeExpired();

            return {
                success: true,
                data: result,
                message: `Cleaned up ${result.deletedCount} expired records`,
            };
        } catch (error) {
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

    @Get('provider/status')
    @ApiOperation({ summary: 'Check weather provider status' })
    async getProviderStatus() {
        try {
            const isValid = await this.weatherProviderService.validateConfiguration();

            return {
                success: true,
                data: {
                    configured: isValid,
                    provider: process.env.WEATHER_PROVIDER || 'mock',
                    timestamp: new Date(),
                },
                message: isValid ? 'Weather provider is configured and working' : 'Weather provider configuration issue',
            };
        } catch (error) {
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'PROVIDER_CHECK_FAILED',
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }
}