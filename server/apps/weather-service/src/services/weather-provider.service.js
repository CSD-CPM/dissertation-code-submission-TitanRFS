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
var WeatherProviderService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.WeatherProviderService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const axios_1 = require("@nestjs/axios");
const cache_manager_1 = require("@nestjs/cache-manager");
const rxjs_1 = require("rxjs");
const weather_record_entity_1 = require("../entities/weather-record.entity");
let WeatherProviderService = WeatherProviderService_1 = class WeatherProviderService {
    configService;
    httpService;
    cacheManager;
    logger = new common_1.Logger(WeatherProviderService_1.name);
    provider;
    apiKey;
    baseUrl;
    timeout;
    units;
    language;
    constructor(configService, httpService, cacheManager) {
        this.configService = configService;
        this.httpService = httpService;
        this.cacheManager = cacheManager;
        this.provider = this.configService.get('weather.provider');
        this.apiKey = this.configService.get('weather.apiKey');
        this.baseUrl = this.configService.get('weather.baseUrl');
        this.timeout = this.configService.get('weather.timeout');
        this.units = this.configService.get('weather.units');
        this.language = this.configService.get('weather.language');
    }
    async getCurrentWeather(locationId, latitude, longitude) {
        const cacheKey = `weather-api-current-${latitude}-${longitude}`;
        let apiResponse = await this.cacheManager.get(cacheKey);
        if (!apiResponse) {
            try {
                apiResponse = await this.fetchCurrentWeather(latitude, longitude);
                if (apiResponse) {
                    const ttl = this.configService.get('weather.cache.currentWeatherTtl');
                    await this.cacheManager.set(cacheKey, apiResponse, ttl);
                }
            }
            catch (error) {
                this.logger.error(`Failed to fetch current weather for ${latitude},${longitude}:`, error);
                return null;
            }
        }
        if (!apiResponse) {
            return null;
        }
        return this.transformCurrentWeatherResponse(locationId, latitude, longitude, apiResponse);
    }
    async getForecast(locationId, latitude, longitude, days = 5) {
        const cacheKey = `weather-api-forecast-${latitude}-${longitude}-${days}`;
        let apiResponse = await this.cacheManager.get(cacheKey);
        if (!apiResponse) {
            try {
                apiResponse = await this.fetchForecast(latitude, longitude, days);
                if (apiResponse) {
                    const ttl = this.configService.get('weather.cache.forecastTtl');
                    await this.cacheManager.set(cacheKey, apiResponse, ttl);
                }
            }
            catch (error) {
                this.logger.error(`Failed to fetch forecast for ${latitude},${longitude}:`, error);
                return [];
            }
        }
        if (!apiResponse) {
            return [];
        }
        return this.transformForecastResponse(locationId, latitude, longitude, apiResponse);
    }
    async getAlerts(locationId, latitude, longitude) {
        const cacheKey = `weather-api-alerts-${latitude}-${longitude}`;
        let apiResponse = await this.cacheManager.get(cacheKey);
        if (!apiResponse) {
            try {
                apiResponse = await this.fetchAlerts(latitude, longitude);
                if (apiResponse) {
                    const ttl = this.configService.get('weather.cache.alertsTtl');
                    await this.cacheManager.set(cacheKey, apiResponse, ttl);
                }
            }
            catch (error) {
                this.logger.error(`Failed to fetch alerts for ${latitude},${longitude}:`, error);
                return null;
            }
        }
        if (!apiResponse || !apiResponse.alerts || apiResponse.alerts.length === 0) {
            return null;
        }
        return this.transformAlertsResponse(locationId, latitude, longitude, apiResponse);
    }
    async fetchCurrentWeather(latitude, longitude) {
        switch (this.provider) {
            case 'openweathermap':
                return this.fetchOpenWeatherMapCurrent(latitude, longitude);
            case 'mock':
                return this.fetchMockCurrent(latitude, longitude);
            default:
                throw new Error(`Unsupported weather provider: ${this.provider}`);
        }
    }
    async fetchForecast(latitude, longitude, days) {
        switch (this.provider) {
            case 'openweathermap':
                return this.fetchOpenWeatherMapForecast(latitude, longitude, days);
            case 'mock':
                return this.fetchMockForecast(latitude, longitude, days);
            default:
                throw new Error(`Unsupported weather provider: ${this.provider}`);
        }
    }
    async fetchAlerts(latitude, longitude) {
        switch (this.provider) {
            case 'openweathermap':
                return this.fetchOpenWeatherMapAlerts(latitude, longitude);
            case 'mock':
                return this.fetchMockAlerts(latitude, longitude);
            default:
                throw new Error(`Unsupported weather provider: ${this.provider}`);
        }
    }
    async fetchOpenWeatherMapCurrent(latitude, longitude) {
        const url = `${this.baseUrl}/weather`;
        const params = {
            lat: latitude,
            lon: longitude,
            appid: this.apiKey,
            units: this.units,
            lang: this.language,
        };
        const response = await (0, rxjs_1.firstValueFrom)(this.httpService.get(url, { params, timeout: this.timeout }));
        return response.data;
    }
    async fetchOpenWeatherMapForecast(latitude, longitude, days) {
        const url = `${this.baseUrl}/forecast`;
        const params = {
            lat: latitude,
            lon: longitude,
            appid: this.apiKey,
            units: this.units,
            lang: this.language,
            cnt: Math.min(days * 8, 40), // 8 forecasts per day, max 40
        };
        const response = await (0, rxjs_1.firstValueFrom)(this.httpService.get(url, { params, timeout: this.timeout }));
        return response.data;
    }
    async fetchOpenWeatherMapAlerts(latitude, longitude) {
        // OpenWeatherMap One Call API includes alerts
        const url = `${this.baseUrl}/onecall`;
        const params = {
            lat: latitude,
            lon: longitude,
            appid: this.apiKey,
            exclude: 'minutely,hourly,daily',
        };
        const response = await (0, rxjs_1.firstValueFrom)(this.httpService.get(url, { params, timeout: this.timeout }));
        return response.data;
    }
    async fetchMockCurrent(latitude, longitude) {
        // Mock weather data for testing
        await new Promise(resolve => setTimeout(resolve, 100)); // Simulate API delay
        return {
            coord: { lon: longitude, lat: latitude },
            weather: [
                {
                    id: 800,
                    main: 'Clear',
                    description: 'clear sky',
                    icon: '01d',
                },
            ],
            main: {
                temp: 22.5,
                feels_like: 24.1,
                temp_min: 20.0,
                temp_max: 25.0,
                pressure: 1013,
                humidity: 65,
            },
            visibility: 10000,
            wind: {
                speed: 3.2,
                deg: 180,
                gust: 4.5,
            },
            clouds: {
                all: 10,
            },
            dt: Math.floor(Date.now() / 1000),
            sys: {
                sunrise: Math.floor((Date.now() - 6 * 60 * 60 * 1000) / 1000),
                sunset: Math.floor((Date.now() + 6 * 60 * 60 * 1000) / 1000),
            },
        };
    }
    async fetchMockForecast(latitude, longitude, days) {
        // Mock forecast data for testing
        await new Promise(resolve => setTimeout(resolve, 150)); // Simulate API delay
        const list = [];
        const now = new Date();
        for (let i = 0; i < days * 8; i++) {
            const forecastTime = new Date(now.getTime() + i * 3 * 60 * 60 * 1000); // 3-hour intervals
            list.push({
                dt: Math.floor(forecastTime.getTime() / 1000),
                main: {
                    temp: 20 + Math.random() * 10,
                    feels_like: 22 + Math.random() * 8,
                    temp_min: 18 + Math.random() * 5,
                    temp_max: 25 + Math.random() * 5,
                    pressure: 1010 + Math.random() * 20,
                    humidity: 50 + Math.random() * 30,
                },
                weather: [
                    {
                        id: 800,
                        main: ['Clear', 'Clouds', 'Rain'][Math.floor(Math.random() * 3)],
                        description: 'mock weather',
                        icon: '01d',
                    },
                ],
                wind: {
                    speed: Math.random() * 10,
                    deg: Math.random() * 360,
                },
                pop: Math.random() * 0.5, // Probability of precipitation
            });
        }
        return {
            cod: '200',
            message: 0,
            cnt: list.length,
            list,
            city: {
                coord: { lat: latitude, lon: longitude },
            },
        };
    }
    async fetchMockAlerts(latitude, longitude) {
        // Mock alerts data for testing
        await new Promise(resolve => setTimeout(resolve, 100)); // Simulate API delay
        // Randomly return alerts or no alerts
        if (Math.random() > 0.7) {
            return {
                alerts: [
                    {
                        sender_name: 'Mock Weather Service',
                        event: 'Thunderstorm Warning',
                        start: Math.floor(Date.now() / 1000),
                        end: Math.floor((Date.now() + 6 * 60 * 60 * 1000) / 1000),
                        description: 'Thunderstorms expected in the area. Take precautions.',
                        tags: ['Thunderstorm'],
                    },
                ],
            };
        }
        return { alerts: [] };
    }
    transformCurrentWeatherResponse(locationId, latitude, longitude, data) {
        const now = new Date();
        const expiresAt = new Date(now.getTime() + this.configService.get('weather.cache.currentWeatherTtl') * 1000);
        return {
            locationId,
            latitude,
            longitude,
            dataType: weather_record_entity_1.WeatherDataType.CURRENT,
            provider: this.getProviderEnum(),
            timestamp: new Date(data.dt * 1000),
            fetchedAt: now,
            temperature: this.extractTemperature(data.main),
            humidity: data.main?.humidity,
            pressure: data.main?.pressure,
            visibility: data.visibility,
            cloudCover: data.clouds?.all,
            condition: this.extractCondition(data.weather?.[0]),
            wind: this.extractWind(data.wind),
            sunrise: data.sys?.sunrise ? new Date(data.sys.sunrise * 1000) : undefined,
            sunset: data.sys?.sunset ? new Date(data.sys.sunset * 1000) : undefined,
            rawData: data,
            expiresAt,
        };
    }
    transformForecastResponse(locationId, latitude, longitude, data) {
        const now = new Date();
        const expiresAt = new Date(now.getTime() + this.configService.get('weather.cache.forecastTtl') * 1000);
        return data.list.map((item) => ({
            locationId,
            latitude,
            longitude,
            dataType: weather_record_entity_1.WeatherDataType.FORECAST,
            provider: this.getProviderEnum(),
            timestamp: new Date(item.dt * 1000),
            fetchedAt: now,
            temperature: this.extractTemperature(item.main),
            humidity: item.main?.humidity,
            pressure: item.main?.pressure,
            cloudCover: item.clouds?.all,
            condition: this.extractCondition(item.weather?.[0]),
            wind: this.extractWind(item.wind),
            precipitation: this.extractPrecipitation(item),
            rawData: item,
            expiresAt,
        }));
    }
    transformAlertsResponse(locationId, latitude, longitude, data) {
        const now = new Date();
        const expiresAt = new Date(now.getTime() + this.configService.get('weather.cache.alertsTtl') * 1000);
        const alerts = data.alerts.map((alert) => ({
            event: alert.event,
            description: alert.description,
            severity: this.mapSeverity(alert.severity || 'Moderate'),
            start: new Date(alert.start * 1000),
            end: new Date(alert.end * 1000),
            areas: alert.areas,
            tags: alert.tags,
        }));
        return {
            locationId,
            latitude,
            longitude,
            dataType: weather_record_entity_1.WeatherDataType.ALERTS,
            provider: this.getProviderEnum(),
            timestamp: now,
            fetchedAt: now,
            alerts,
            rawData: data,
            expiresAt,
        };
    }
    extractTemperature(main) {
        if (!main)
            return undefined;
        return {
            current: main.temp,
            feelsLike: main.feels_like,
            min: main.temp_min,
            max: main.temp_max,
            unit: this.getTemperatureUnit(),
        };
    }
    extractCondition(weather) {
        if (!weather)
            return undefined;
        return {
            main: weather.main,
            description: weather.description,
            icon: weather.icon,
        };
    }
    extractWind(wind) {
        if (!wind)
            return undefined;
        return {
            speed: wind.speed,
            direction: wind.deg,
            gust: wind.gust,
            unit: this.getWindUnit(),
        };
    }
    extractPrecipitation(item) {
        const precipitation = {};
        if (item.rain) {
            precipitation.rain1h = item.rain['1h'];
            precipitation.rain3h = item.rain['3h'];
        }
        if (item.snow) {
            precipitation.snow1h = item.snow['1h'];
            precipitation.snow3h = item.snow['3h'];
        }
        if (item.pop !== undefined) {
            precipitation.probability = item.pop * 100; // Convert to percentage
        }
        return Object.keys(precipitation).length > 0 ? precipitation : undefined;
    }
    getProviderEnum() {
        switch (this.provider) {
            case 'openweathermap':
                return weather_record_entity_1.WeatherProvider.OPENWEATHERMAP;
            case 'weatherapi':
                return weather_record_entity_1.WeatherProvider.WEATHERAPI;
            case 'accuweather':
                return weather_record_entity_1.WeatherProvider.ACCUWEATHER;
            case 'mock':
                return weather_record_entity_1.WeatherProvider.MOCK;
            default:
                return weather_record_entity_1.WeatherProvider.MOCK;
        }
    }
    getTemperatureUnit() {
        switch (this.units) {
            case 'metric':
                return 'C';
            case 'imperial':
                return 'F';
            case 'standard':
                return 'K';
            default:
                return 'C';
        }
    }
    getWindUnit() {
        switch (this.units) {
            case 'metric':
                return 'm/s';
            case 'imperial':
                return 'mph';
            default:
                return 'm/s';
        }
    }
    mapSeverity(severity) {
        const severityMap = {
            'minor': 'Minor',
            'moderate': 'Moderate',
            'severe': 'Severe',
            'extreme': 'Extreme',
        };
        return severityMap[severity.toLowerCase()] || 'Moderate';
    }
    async validateConfiguration() {
        if (this.provider === 'mock') {
            return true;
        }
        if (!this.apiKey) {
            this.logger.error('Weather API key not configured');
            return false;
        }
        try {
            // Test API with a simple request
            await this.fetchCurrentWeather(0, 0); // Greenwich
            return true;
        }
        catch (error) {
            this.logger.error('Weather API configuration validation failed:', error);
            return false;
        }
    }
};
exports.WeatherProviderService = WeatherProviderService;
exports.WeatherProviderService = WeatherProviderService = WeatherProviderService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(2, (0, common_1.Inject)(cache_manager_1.CACHE_MANAGER)),
    __metadata("design:paramtypes", [config_1.ConfigService,
        axios_1.HttpService, Object])
], WeatherProviderService);
//# sourceMappingURL=weather-provider.service.js.map