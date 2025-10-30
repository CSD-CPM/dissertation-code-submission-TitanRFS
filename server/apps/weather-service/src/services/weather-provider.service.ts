import { Injectable, Logger, Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { firstValueFrom } from 'rxjs';
import {
    WeatherRecord,
    WeatherDataType,
    WeatherProvider,
    Temperature,
    Wind,
    Precipitation,
    WeatherCondition,
    WeatherAlert
} from '../entities/weather-record.entity';
import { CreateWeatherRecord } from '../schemas/weather-record.schema';

export interface WeatherApiResponse {
    current?: any;
    forecast?: any;
    alerts?: any[];
}

@Injectable()
export class WeatherProviderService {
    private readonly logger = new Logger(WeatherProviderService.name);
    private readonly provider: string;
    private readonly apiKey: string;
    private readonly baseUrl: string;
    private readonly timeout: number;
    private readonly units: string;
    private readonly language: string;

    constructor(
        private configService: ConfigService,
        private httpService: HttpService,
        @Inject(CACHE_MANAGER) private cacheManager: Cache,
    ) {
        this.provider = this.configService.get<string>('weather.provider');
        this.apiKey = this.configService.get<string>('weather.apiKey');
        this.baseUrl = this.configService.get<string>('weather.baseUrl');
        this.timeout = this.configService.get<number>('weather.timeout');
        this.units = this.configService.get<string>('weather.units');
        this.language = this.configService.get<string>('weather.language');
    }

    async getCurrentWeather(
        locationId: string,
        latitude: number,
        longitude: number,
    ): Promise<CreateWeatherRecord | null> {
        const cacheKey = `weather-api-current-${latitude}-${longitude}`;
        let apiResponse = await this.cacheManager.get<any>(cacheKey);

        if (!apiResponse) {
            try {
                apiResponse = await this.fetchCurrentWeather(latitude, longitude);

                if (apiResponse) {
                    const ttl = this.configService.get<number>('weather.cache.currentWeatherTtl');
                    await this.cacheManager.set(cacheKey, apiResponse, ttl);
                }
            } catch (error) {
                this.logger.error(`Failed to fetch current weather for ${latitude},${longitude}:`, error);
                return null;
            }
        }

        if (!apiResponse) {
            return null;
        }

        return this.transformCurrentWeatherResponse(locationId, latitude, longitude, apiResponse);
    }

    async getForecast(
        locationId: string,
        latitude: number,
        longitude: number,
        days: number = 5,
    ): Promise<CreateWeatherRecord[]> {
        const cacheKey = `weather-api-forecast-${latitude}-${longitude}-${days}`;
        let apiResponse = await this.cacheManager.get<any>(cacheKey);

        if (!apiResponse) {
            try {
                apiResponse = await this.fetchForecast(latitude, longitude, days);

                if (apiResponse) {
                    const ttl = this.configService.get<number>('weather.cache.forecastTtl');
                    await this.cacheManager.set(cacheKey, apiResponse, ttl);
                }
            } catch (error) {
                this.logger.error(`Failed to fetch forecast for ${latitude},${longitude}:`, error);
                return [];
            }
        }

        if (!apiResponse) {
            return [];
        }

        return this.transformForecastResponse(locationId, latitude, longitude, apiResponse);
    }

    async getAlerts(
        locationId: string,
        latitude: number,
        longitude: number,
    ): Promise<CreateWeatherRecord | null> {
        const cacheKey = `weather-api-alerts-${latitude}-${longitude}`;
        let apiResponse = await this.cacheManager.get<any>(cacheKey);

        if (!apiResponse) {
            try {
                apiResponse = await this.fetchAlerts(latitude, longitude);

                if (apiResponse) {
                    const ttl = this.configService.get<number>('weather.cache.alertsTtl');
                    await this.cacheManager.set(cacheKey, apiResponse, ttl);
                }
            } catch (error) {
                this.logger.error(`Failed to fetch alerts for ${latitude},${longitude}:`, error);
                return null;
            }
        }

        if (!apiResponse || !apiResponse.alerts || apiResponse.alerts.length === 0) {
            return null;
        }

        return this.transformAlertsResponse(locationId, latitude, longitude, apiResponse);
    }

    private async fetchCurrentWeather(latitude: number, longitude: number): Promise<any> {
        switch (this.provider) {
            case 'openweathermap':
                return this.fetchOpenWeatherMapCurrent(latitude, longitude);
            case 'mock':
                return this.fetchMockCurrent(latitude, longitude);
            default:
                throw new Error(`Unsupported weather provider: ${this.provider}`);
        }
    }

    private async fetchForecast(latitude: number, longitude: number, days: number): Promise<any> {
        switch (this.provider) {
            case 'openweathermap':
                return this.fetchOpenWeatherMapForecast(latitude, longitude, days);
            case 'mock':
                return this.fetchMockForecast(latitude, longitude, days);
            default:
                throw new Error(`Unsupported weather provider: ${this.provider}`);
        }
    }

    private async fetchAlerts(latitude: number, longitude: number): Promise<any> {
        switch (this.provider) {
            case 'openweathermap':
                return this.fetchOpenWeatherMapAlerts(latitude, longitude);
            case 'mock':
                return this.fetchMockAlerts(latitude, longitude);
            default:
                throw new Error(`Unsupported weather provider: ${this.provider}`);
        }
    }

    private async fetchOpenWeatherMapCurrent(latitude: number, longitude: number): Promise<any> {
        const url = `${this.baseUrl}/weather`;
        const params = {
            lat: latitude,
            lon: longitude,
            appid: this.apiKey,
            units: this.units,
            lang: this.language,
        };

        const response = await firstValueFrom(
            this.httpService.get(url, { params, timeout: this.timeout })
        );

        return response.data;
    }

    private async fetchOpenWeatherMapForecast(latitude: number, longitude: number, days: number): Promise<any> {
        const url = `${this.baseUrl}/forecast`;
        const params = {
            lat: latitude,
            lon: longitude,
            appid: this.apiKey,
            units: this.units,
            lang: this.language,
            cnt: Math.min(days * 8, 40), // 8 forecasts per day, max 40
        };

        const response = await firstValueFrom(
            this.httpService.get(url, { params, timeout: this.timeout })
        );

        return response.data;
    }

    private async fetchOpenWeatherMapAlerts(latitude: number, longitude: number): Promise<any> {
        // OpenWeatherMap One Call API includes alerts
        const url = `${this.baseUrl}/onecall`;
        const params = {
            lat: latitude,
            lon: longitude,
            appid: this.apiKey,
            exclude: 'minutely,hourly,daily',
        };

        const response = await firstValueFrom(
            this.httpService.get(url, { params, timeout: this.timeout })
        );

        return response.data;
    }

    private async fetchMockCurrent(latitude: number, longitude: number): Promise<any> {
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

    private async fetchMockForecast(latitude: number, longitude: number, days: number): Promise<any> {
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

    private async fetchMockAlerts(latitude: number, longitude: number): Promise<any> {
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

    private transformCurrentWeatherResponse(
        locationId: string,
        latitude: number,
        longitude: number,
        data: any,
    ): CreateWeatherRecord {
        const now = new Date();
        const expiresAt = new Date(now.getTime() + this.configService.get<number>('weather.cache.currentWeatherTtl') * 1000);

        this.logger.debug(`Transforming weather response with locationId: ${locationId}`);

        return {
            locationId,
            latitude,
            longitude,
            dataType: WeatherDataType.CURRENT,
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

    private transformForecastResponse(
        locationId: string,
        latitude: number,
        longitude: number,
        data: any,
    ): CreateWeatherRecord[] {
        const now = new Date();
        const expiresAt = new Date(now.getTime() + this.configService.get<number>('weather.cache.forecastTtl') * 1000);

        this.logger.debug(`Transforming forecast response with locationId: ${locationId}`);

        return data.list.map((item: any) => ({
            locationId,
            latitude,
            longitude,
            dataType: WeatherDataType.FORECAST,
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

    private transformAlertsResponse(
        locationId: string,
        latitude: number,
        longitude: number,
        data: any,
    ): CreateWeatherRecord {
        const now = new Date();
        const expiresAt = new Date(now.getTime() + this.configService.get<number>('weather.cache.alertsTtl') * 1000);

        const alerts: any[] = data.alerts.map((alert: any) => ({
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
            dataType: WeatherDataType.ALERTS,
            provider: this.getProviderEnum(),
            timestamp: now,
            fetchedAt: now,
            alerts,
            rawData: data,
            expiresAt,
        };
    }

    private extractTemperature(main: any): any {
        if (!main) return undefined;

        return {
            current: main.temp,
            feelsLike: main.feels_like,
            min: main.temp_min,
            max: main.temp_max,
            unit: this.getTemperatureUnit(),
        };
    }

    private extractCondition(weather: any): WeatherCondition | undefined {
        if (!weather) return undefined;

        return {
            main: weather.main,
            description: weather.description,
            icon: weather.icon,
        };
    }

    private extractWind(wind: any): any {
        if (!wind) return undefined;

        return {
            speed: wind.speed,
            direction: wind.deg,
            gust: wind.gust,
            unit: this.getWindUnit(),
        };
    }

    private extractPrecipitation(item: any): Precipitation | undefined {
        const precipitation: Precipitation = {};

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

    private getProviderEnum(): WeatherProvider {
        switch (this.provider) {
            case 'openweathermap':
                return WeatherProvider.OPENWEATHERMAP;
            case 'weatherapi':
                return WeatherProvider.WEATHERAPI;
            case 'accuweather':
                return WeatherProvider.ACCUWEATHER;
            case 'mock':
                return WeatherProvider.MOCK;
            default:
                return WeatherProvider.MOCK;
        }
    }

    private getTemperatureUnit(): string {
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

    private getWindUnit(): string {
        switch (this.units) {
            case 'metric':
                return 'm/s';
            case 'imperial':
                return 'mph';
            default:
                return 'm/s';
        }
    }

    private mapSeverity(severity: string): string {
        const severityMap: Record<string, string> = {
            'minor': 'Minor',
            'moderate': 'Moderate',
            'severe': 'Severe',
            'extreme': 'Extreme',
        };

        return severityMap[severity.toLowerCase()] || 'Moderate';
    }

    async validateConfiguration(): Promise<boolean> {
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
        } catch (error) {
            this.logger.error('Weather API configuration validation failed:', error);
            return false;
        }
    }
}