"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var WeatherController_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.WeatherController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const weather_record_service_1 = require("../services/weather-record.service");
const weather_provider_service_1 = require("../services/weather-provider.service");
const location_link_service_1 = require("../services/location-link.service");
const weather_record_entity_1 = require("../entities/weather-record.entity");
let WeatherController = WeatherController_1 = class WeatherController {
    weatherRecordService;
    weatherProviderService;
    locationLinkService;
    logger = new common_1.Logger(WeatherController_1.name);
    constructor(weatherRecordService, weatherProviderService, locationLinkService) {
        this.weatherRecordService = weatherRecordService;
        this.weatherProviderService = weatherProviderService;
        this.locationLinkService = locationLinkService;
    }
    async getCurrentWeatherByField(fieldId) {
        try {
            // Get location link for the field
            const locationLink = await this.locationLinkService.findByFieldId(fieldId);
            // Try to get cached weather data first
            let currentWeather = await this.weatherRecordService.findCurrentWeather(locationLink.id);
            // If no cached data or expired, fetch from API
            if (!currentWeather) {
                this.logger.log(`Fetching current weather from API for field ${fieldId}`);
                const weatherData = await this.weatherProviderService.getCurrentWeather(locationLink.id, locationLink.latitude, locationLink.longitude);
                if (weatherData) {
                    currentWeather = await this.weatherRecordService.create(weatherData);
                    await this.locationLinkService.updateWeatherTimestamp(locationLink.id);
                }
            }
            return {
                success: true,
                data: currentWeather,
                message: currentWeather ? 'Current weather retrieved successfully' : 'No weather data available',
            };
        }
        catch (error) {
            this.logger.error(`Failed to get current weather for field ${fieldId}:`, error);
            throw new common_1.HttpException({
                success: false,
                message: error.message,
                error: 'WEATHER_FETCH_FAILED',
            }, error.status || common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async getCurrentWeatherByCoordinates(latitude, longitude) {
        try {
            // Try to find existing weather data near these coordinates
            const existingWeather = await this.weatherRecordService.findByCoordinates(latitude, longitude, weather_record_entity_1.WeatherDataType.CURRENT, 5);
            if (existingWeather.length > 0) {
                return {
                    success: true,
                    data: existingWeather[0],
                    message: 'Current weather retrieved from cache',
                };
            }
            // Fetch from API
            this.logger.log(`Fetching current weather from API for coordinates ${latitude},${longitude}`);
            const weatherData = await this.weatherProviderService.getCurrentWeather(`coord_${latitude}_${longitude}`, latitude, longitude);
            let currentWeather = null;
            if (weatherData) {
                currentWeather = await this.weatherRecordService.create(weatherData);
            }
            return {
                success: true,
                data: currentWeather,
                message: currentWeather ? 'Current weather retrieved successfully' : 'No weather data available',
            };
        }
        catch (error) {
            this.logger.error(`Failed to get current weather for coordinates ${latitude},${longitude}:`, error);
            throw new common_1.HttpException({
                success: false,
                message: error.message,
                error: 'WEATHER_FETCH_FAILED',
            }, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async getForecastByField(fieldId, days = 5) {
        try {
            // Get location link for the field
            const locationLink = await this.locationLinkService.findByFieldId(fieldId);
            // Try to get cached forecast data first
            let forecast = await this.weatherRecordService.findForecast(locationLink.id, days);
            // If no cached data or insufficient data, fetch from API
            if (forecast.length === 0) {
                this.logger.log(`Fetching forecast from API for field ${fieldId}`);
                const forecastData = await this.weatherProviderService.getForecast(locationLink.id, locationLink.latitude, locationLink.longitude, days);
                if (forecastData.length > 0) {
                    forecast = await this.weatherRecordService.bulkCreate(forecastData);
                    await this.locationLinkService.updateWeatherTimestamp(locationLink.id);
                }
            }
            return {
                success: true,
                data: forecast,
                message: `Retrieved ${forecast.length} forecast records`,
            };
        }
        catch (error) {
            this.logger.error(`Failed to get forecast for field ${fieldId}:`, error);
            throw new common_1.HttpException({
                success: false,
                message: error.message,
                error: 'FORECAST_FETCH_FAILED',
            }, error.status || common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async getForecastByCoordinates(query) {
        try {
            const { latitude, longitude, days } = query;
            // Try to find existing forecast data near these coordinates
            const existingForecast = await this.weatherRecordService.findByCoordinates(latitude, longitude, weather_record_entity_1.WeatherDataType.FORECAST, 5);
            if (existingForecast.length >= days) {
                return {
                    success: true,
                    data: existingForecast.slice(0, days * 8), // Approximate hourly data
                    message: 'Forecast retrieved from cache',
                };
            }
            // Fetch from API
            this.logger.log(`Fetching forecast from API for coordinates ${latitude},${longitude}`);
            const forecastData = await this.weatherProviderService.getForecast(`coord_${latitude}_${longitude}`, latitude, longitude, days);
            let forecast = [];
            if (forecastData.length > 0) {
                forecast = await this.weatherRecordService.bulkCreate(forecastData);
            }
            return {
                success: true,
                data: forecast,
                message: `Retrieved ${forecast.length} forecast records`,
            };
        }
        catch (error) {
            this.logger.error(`Failed to get forecast for coordinates ${query.latitude},${query.longitude}:`, error);
            throw new common_1.HttpException({
                success: false,
                message: error.message,
                error: 'FORECAST_FETCH_FAILED',
            }, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async getAlertsByField(fieldId) {
        try {
            // Get location link for the field
            const locationLink = await this.locationLinkService.findByFieldId(fieldId);
            // Try to get cached alerts first
            let alerts = await this.weatherRecordService.findActiveAlerts(locationLink.id);
            // If no cached alerts, fetch from API
            if (alerts.length === 0) {
                this.logger.log(`Fetching alerts from API for field ${fieldId}`);
                const alertData = await this.weatherProviderService.getAlerts(locationLink.id, locationLink.latitude, locationLink.longitude);
                if (alertData) {
                    const createdAlert = await this.weatherRecordService.create(alertData);
                    alerts = [createdAlert];
                    await this.locationLinkService.updateWeatherTimestamp(locationLink.id);
                }
            }
            return {
                success: true,
                data: alerts,
                message: `Retrieved ${alerts.length} active alerts`,
            };
        }
        catch (error) {
            this.logger.error(`Failed to get alerts for field ${fieldId}:`, error);
            throw new common_1.HttpException({
                success: false,
                message: error.message,
                error: 'ALERTS_FETCH_FAILED',
            }, error.status || common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async getHistoricalByField(fieldId, startDate, endDate) {
        try {
            // Get location link for the field
            const locationLink = await this.locationLinkService.findByFieldId(fieldId);
            const start = new Date(startDate);
            const end = new Date(endDate);
            // Get historical data from database
            const historical = await this.weatherRecordService.findHistorical(locationLink.id, start, end);
            return {
                success: true,
                data: historical,
                message: `Retrieved ${historical.length} historical records`,
            };
        }
        catch (error) {
            this.logger.error(`Failed to get historical weather for field ${fieldId}:`, error);
            throw new common_1.HttpException({
                success: false,
                message: error.message,
                error: 'HISTORICAL_FETCH_FAILED',
            }, error.status || common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async getWeatherRecords(page = 1, limit = 10, dataType, provider, locationId) {
        try {
            const result = await this.weatherRecordService.findAll(page, limit, dataType, provider, locationId);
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
        }
        catch (error) {
            throw new common_1.HttpException({
                success: false,
                message: error.message,
                error: 'RECORDS_FETCH_FAILED',
            }, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async getWeatherStats() {
        try {
            const stats = await this.weatherRecordService.getWeatherStats();
            return {
                success: true,
                data: stats,
                message: 'Weather statistics retrieved successfully',
            };
        }
        catch (error) {
            throw new common_1.HttpException({
                success: false,
                message: error.message,
                error: 'STATS_FETCH_FAILED',
            }, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async cleanupExpiredRecords() {
        try {
            const result = await this.weatherRecordService.removeExpired();
            return {
                success: true,
                data: result,
                message: `Cleaned up ${result.deletedCount} expired records`,
            };
        }
        catch (error) {
            throw new common_1.HttpException({
                success: false,
                message: error.message,
                error: 'CLEANUP_FAILED',
            }, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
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
        }
        catch (error) {
            throw new common_1.HttpException({
                success: false,
                message: error.message,
                error: 'PROVIDER_CHECK_FAILED',
            }, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
};
exports.WeatherController = WeatherController;
__decorate([
    (0, common_1.Get)('current/:fieldId'),
    (0, swagger_1.ApiOperation)({ summary: 'Get current weather for a field' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Current weather retrieved successfully' }),
    __param(0, (0, common_1.Param)('fieldId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], WeatherController.prototype, "getCurrentWeatherByField", null);
__decorate([
    (0, common_1.Get)('current'),
    (0, swagger_1.ApiOperation)({ summary: 'Get current weather by coordinates' }),
    (0, swagger_1.ApiQuery)({ name: 'latitude', required: true, description: 'Latitude' }),
    (0, swagger_1.ApiQuery)({ name: 'longitude', required: true, description: 'Longitude' }),
    __param(0, (0, common_1.Query)('latitude')),
    __param(1, (0, common_1.Query)('longitude')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Number]),
    __metadata("design:returntype", Promise)
], WeatherController.prototype, "getCurrentWeatherByCoordinates", null);
__decorate([
    (0, common_1.Get)('forecast/:fieldId'),
    (0, swagger_1.ApiOperation)({ summary: 'Get weather forecast for a field' }),
    (0, swagger_1.ApiQuery)({ name: 'days', required: false, description: 'Number of forecast days (1-16)' }),
    __param(0, (0, common_1.Param)('fieldId')),
    __param(1, (0, common_1.Query)('days', new common_1.ParseIntPipe({ optional: true }))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Number]),
    __metadata("design:returntype", Promise)
], WeatherController.prototype, "getForecastByField", null);
__decorate([
    (0, common_1.Get)('forecast'),
    (0, swagger_1.ApiOperation)({ summary: 'Get weather forecast by coordinates' }),
    (0, swagger_1.ApiQuery)({ name: 'latitude', required: true, description: 'Latitude' }),
    (0, swagger_1.ApiQuery)({ name: 'longitude', required: true, description: 'Longitude' }),
    (0, swagger_1.ApiQuery)({ name: 'days', required: false, description: 'Number of forecast days (1-16)' }),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], WeatherController.prototype, "getForecastByCoordinates", null);
__decorate([
    (0, common_1.Get)('alerts/:fieldId'),
    (0, swagger_1.ApiOperation)({ summary: 'Get weather alerts for a field' }),
    __param(0, (0, common_1.Param)('fieldId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], WeatherController.prototype, "getAlertsByField", null);
__decorate([
    (0, common_1.Get)('historical/:fieldId'),
    (0, swagger_1.ApiOperation)({ summary: 'Get historical weather for a field' }),
    (0, swagger_1.ApiQuery)({ name: 'startDate', required: true, description: 'Start date (ISO string)' }),
    (0, swagger_1.ApiQuery)({ name: 'endDate', required: true, description: 'End date (ISO string)' }),
    __param(0, (0, common_1.Param)('fieldId')),
    __param(1, (0, common_1.Query)('startDate')),
    __param(2, (0, common_1.Query)('endDate')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", Promise)
], WeatherController.prototype, "getHistoricalByField", null);
__decorate([
    (0, common_1.Get)('records'),
    (0, swagger_1.ApiOperation)({ summary: 'Get weather records with filters' }),
    (0, swagger_1.ApiQuery)({ name: 'page', required: false, description: 'Page number' }),
    (0, swagger_1.ApiQuery)({ name: 'limit', required: false, description: 'Items per page' }),
    (0, swagger_1.ApiQuery)({ name: 'dataType', required: false, description: 'Weather data type' }),
    (0, swagger_1.ApiQuery)({ name: 'provider', required: false, description: 'Weather provider' }),
    (0, swagger_1.ApiQuery)({ name: 'locationId', required: false, description: 'Location ID' }),
    __param(0, (0, common_1.Query)('page', new common_1.ParseIntPipe({ optional: true }))),
    __param(1, (0, common_1.Query)('limit', new common_1.ParseIntPipe({ optional: true }))),
    __param(2, (0, common_1.Query)('dataType')),
    __param(3, (0, common_1.Query)('provider')),
    __param(4, (0, common_1.Query)('locationId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Number, String, String, String]),
    __metadata("design:returntype", Promise)
], WeatherController.prototype, "getWeatherRecords", null);
__decorate([
    (0, common_1.Get)('stats'),
    (0, swagger_1.ApiOperation)({ summary: 'Get weather service statistics' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], WeatherController.prototype, "getWeatherStats", null);
__decorate([
    (0, common_1.Post)('cleanup'),
    (0, swagger_1.ApiOperation)({ summary: 'Clean up expired weather records' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], WeatherController.prototype, "cleanupExpiredRecords", null);
__decorate([
    (0, common_1.Get)('provider/status'),
    (0, swagger_1.ApiOperation)({ summary: 'Check weather provider status' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], WeatherController.prototype, "getProviderStatus", null);
exports.WeatherController = WeatherController = WeatherController_1 = __decorate([
    (0, swagger_1.ApiTags)('weather'),
    (0, common_1.Controller)('weather'),
    __metadata("design:paramtypes", [weather_record_service_1.WeatherRecordService,
        weather_provider_service_1.WeatherProviderService,
        location_link_service_1.LocationLinkService])
], WeatherController);
//# sourceMappingURL=weather.controller.js.map