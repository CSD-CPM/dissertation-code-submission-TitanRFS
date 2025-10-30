import { Injectable, Logger, Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { WeatherRecordService } from './weather-record.service';
import { WeatherProviderService } from './weather-provider.service';
import { LocationLinkService } from './location-link.service';
import { WeatherDataType } from '../entities/weather-record.entity';
import { CreateWeatherRecord } from '../schemas/weather-record.schema';

export interface WeatherDataOptions {
    forceRefresh?: boolean;
    includeRawData?: boolean;
    maxAge?: number; // Maximum age in seconds
}

export interface HourlyForecast {
    timestamp: Date;
    temperature: number;
    humidity: number;
    precipitation: number;
    windSpeed: number;
    condition: string;
}

export interface DailyForecast {
    date: Date;
    temperatureMin: number;
    temperatureMax: number;
    humidity: number;
    precipitation: number;
    windSpeed: number;
    condition: string;
    hourlyData?: HourlyForecast[];
}

export interface WeatherSummary {
    current: any;
    forecast: {
        daily: DailyForecast[];
        hourly: HourlyForecast[];
    };
    alerts: any[];
    lastUpdated: Date;
    source: string;
}

@Injectable()
export class WeatherDataService {
    private readonly logger = new Logger(WeatherDataService.name);

    constructor(
        @Inject(CACHE_MANAGER) private cacheManager: Cache,
        private configService: ConfigService,
        private weatherRecordService: WeatherRecordService,
        private weatherProviderService: WeatherProviderService,
        private locationLinkService: LocationLinkService,
    ) { }

    /**
     * Get comprehensive weather data for a field with cache-first strategy
     */
    async getWeatherDataByField(
        fieldId: string,
        options: WeatherDataOptions = {},
    ): Promise<WeatherSummary> {
        const cacheKey = `weather-summary-${fieldId}`;

        // Try cache first unless force refresh is requested
        if (!options.forceRefresh) {
            const cached = await this.cacheManager.get<WeatherSummary>(cacheKey);
            if (cached && this.isCacheValid(cached, options.maxAge)) {
                this.logger.debug(`Returning cached weather data for field ${fieldId}`);
                return cached;
            }
        }

        // Get location link for the field
        const locationLink = await this.locationLinkService.findByFieldId(fieldId);

        // Get the MongoDB _id as a string (works for both Document and plain objects)
        const locationId = locationLink._id?.toString() || locationLink.id || locationLink._id;

        // Fetch fresh data
        const weatherSummary = await this.fetchComprehensiveWeatherData(
            locationId,
            locationLink.latitude,
            locationLink.longitude,
            options,
        );

        // Cache the result
        const ttl = this.configService.get<number>('weather.cache.currentWeatherTtl', 600);
        await this.cacheManager.set(cacheKey, weatherSummary, ttl);

        // Update location link timestamp  
        const updateId = locationLink._id?.toString() || locationLink.id || locationLink._id;
        await this.locationLinkService.updateWeatherTimestamp(updateId);

        return weatherSummary;
    }

    /**
     * Get comprehensive weather data by coordinates with cache-first strategy
     */
    async getWeatherDataByCoordinates(
        latitude: number,
        longitude: number,
        options: WeatherDataOptions = {},
    ): Promise<WeatherSummary> {
        const locationId = `coord_${latitude}_${longitude}`;
        const cacheKey = `weather-summary-coord-${latitude}-${longitude}`;

        // Try cache first unless force refresh is requested
        if (!options.forceRefresh) {
            const cached = await this.cacheManager.get<WeatherSummary>(cacheKey);
            if (cached && this.isCacheValid(cached, options.maxAge)) {
                this.logger.debug(`Returning cached weather data for coordinates ${latitude},${longitude}`);
                return cached;
            }
        }

        // Fetch fresh data
        const weatherSummary = await this.fetchComprehensiveWeatherData(
            locationId,
            latitude,
            longitude,
            options,
        );

        // Cache the result
        const ttl = this.configService.get<number>('weather.cache.currentWeatherTtl', 600);
        await this.cacheManager.set(cacheKey, weatherSummary, ttl);

        return weatherSummary;
    }

    /**
     * Get detailed hourly forecast for a field
     */
    async getHourlyForecast(
        fieldId: string,
        hours: number = 24,
        options: WeatherDataOptions = {},
    ): Promise<HourlyForecast[]> {
        const cacheKey = `hourly-forecast-${fieldId}-${hours}`;

        // Try cache first
        if (!options.forceRefresh) {
            const cached = await this.cacheManager.get<HourlyForecast[]>(cacheKey);
            if (cached) {
                this.logger.debug(`Returning cached hourly forecast for field ${fieldId}`);
                return cached;
            }
        }

        // Get location link
        const locationLink = await this.locationLinkService.findByFieldId(fieldId);

        // Fetch forecast data
        const forecastRecords = await this.weatherProviderService.getForecast(
            locationLink.id,
            locationLink.latitude,
            locationLink.longitude,
            Math.ceil(hours / 24), // Convert hours to days
        );

        // Transform to hourly format
        const hourlyForecast = this.transformToHourlyForecast(forecastRecords, hours);

        // Cache the result
        const ttl = this.configService.get<number>('weather.cache.forecastTtl', 3600);
        await this.cacheManager.set(cacheKey, hourlyForecast, ttl);

        return hourlyForecast;
    }

    /**
     * Get detailed daily forecast for a field
     */
    async getDailyForecast(
        fieldId: string,
        days: number = 7,
        includeHourly: boolean = false,
        options: WeatherDataOptions = {},
    ): Promise<DailyForecast[]> {
        const cacheKey = `daily-forecast-${fieldId}-${days}-${includeHourly}`;

        // Try cache first
        if (!options.forceRefresh) {
            const cached = await this.cacheManager.get<DailyForecast[]>(cacheKey);
            if (cached) {
                this.logger.debug(`Returning cached daily forecast for field ${fieldId}`);
                return cached;
            }
        }

        // Get location link
        const locationLink = await this.locationLinkService.findByFieldId(fieldId);

        // Fetch forecast data
        const forecastRecords = await this.weatherProviderService.getForecast(
            locationLink.id,
            locationLink.latitude,
            locationLink.longitude,
            days,
        );

        // Transform to daily format
        const dailyForecast = this.transformToDailyForecast(forecastRecords, includeHourly);

        // Cache the result
        const ttl = this.configService.get<number>('weather.cache.forecastTtl', 3600);
        await this.cacheManager.set(cacheKey, dailyForecast, ttl);

        return dailyForecast;
    }

    /**
     * Get active weather alerts for a field
     */
    async getWeatherAlerts(
        fieldId: string,
        options: WeatherDataOptions = {},
    ): Promise<any[]> {
        const cacheKey = `weather-alerts-${fieldId}`;

        // Try cache first
        if (!options.forceRefresh) {
            const cached = await this.cacheManager.get<any[]>(cacheKey);
            if (cached) {
                this.logger.debug(`Returning cached weather alerts for field ${fieldId}`);
                return cached;
            }
        }

        // Get location link
        const locationLink = await this.locationLinkService.findByFieldId(fieldId);

        // Fetch alerts
        const alertData = await this.weatherProviderService.getAlerts(
            locationLink.id,
            locationLink.latitude,
            locationLink.longitude,
        );

        const alerts = alertData?.alerts || [];

        // Cache the result
        const ttl = this.configService.get<number>('weather.cache.alertsTtl', 300);
        await this.cacheManager.set(cacheKey, alerts, ttl);

        return alerts;
    }

    /**
     * Bulk fetch weather data for multiple fields
     */
    async getBulkWeatherData(
        fieldIds: string[],
        options: WeatherDataOptions = {},
    ): Promise<Record<string, WeatherSummary>> {
        const results: Record<string, WeatherSummary> = {};

        // Process in batches to avoid overwhelming the API
        const batchSize = 5;
        for (let i = 0; i < fieldIds.length; i += batchSize) {
            const batch = fieldIds.slice(i, i + batchSize);
            const batchPromises = batch.map(async (fieldId) => {
                try {
                    const weatherData = await this.getWeatherDataByField(fieldId, options);
                    return { fieldId, weatherData };
                } catch (error) {
                    this.logger.error(`Failed to get weather data for field ${fieldId}:`, error);
                    return { fieldId, weatherData: null };
                }
            });

            const batchResults = await Promise.all(batchPromises);
            batchResults.forEach(({ fieldId, weatherData }) => {
                if (weatherData) {
                    results[fieldId] = weatherData;
                }
            });

            // Add delay between batches to respect rate limits
            if (i + batchSize < fieldIds.length) {
                await new Promise(resolve => setTimeout(resolve, 1000));
            }
        }

        return results;
    }

    /**
     * Preload weather data for fields (background task)
     */
    async preloadWeatherData(tenantId: string): Promise<void> {
        try {
            const locationLinks = await this.locationLinkService.findByTenantId(tenantId);

            this.logger.log(`Preloading weather data for ${locationLinks.length} locations`);

            // Process in small batches to avoid overwhelming the system
            const batchSize = 3;
            for (let i = 0; i < locationLinks.length; i += batchSize) {
                const batch = locationLinks.slice(i, i + batchSize);

                const batchPromises = batch.map(async (locationLink) => {
                    try {
                        await this.fetchComprehensiveWeatherData(
                            locationLink.id,
                            locationLink.latitude,
                            locationLink.longitude,
                            { forceRefresh: false },
                        );
                    } catch (error) {
                        this.logger.warn(`Failed to preload weather data for location ${locationLink.id}:`, error);
                    }
                });

                await Promise.all(batchPromises);

                // Add delay between batches
                await new Promise(resolve => setTimeout(resolve, 2000));
            }

            this.logger.log(`Completed preloading weather data for tenant ${tenantId}`);
        } catch (error) {
            this.logger.error(`Failed to preload weather data for tenant ${tenantId}:`, error);
        }
    }

    /**
     * Clear weather cache for a field
     */
    async clearWeatherCache(fieldId: string): Promise<void> {
        const patterns = [
            `weather-summary-${fieldId}`,
            `hourly-forecast-${fieldId}-*`,
            `daily-forecast-${fieldId}-*`,
            `weather-alerts-${fieldId}`,
        ];

        for (const pattern of patterns) {
            await this.cacheManager.del(pattern);
        }

        this.logger.log(`Cleared weather cache for field ${fieldId}`);
    }

    /**
     * Get cache statistics
     */
    async getCacheStats(): Promise<{
        totalCacheKeys: number;
        cacheHitRate: number;
        averageResponseTime: number;
    }> {
        // This would need to be implemented based on your cache manager
        // For now, return mock data
        return {
            totalCacheKeys: 0,
            cacheHitRate: 0.85,
            averageResponseTime: 150,
        };
    }

    private async fetchComprehensiveWeatherData(
        locationId: string,
        latitude: number,
        longitude: number,
        options: WeatherDataOptions,
    ): Promise<WeatherSummary> {
        const startTime = Date.now();

        try {
            // Fetch all weather data in parallel
            const [currentWeather, forecastData, alertData] = await Promise.all([
                this.weatherProviderService.getCurrentWeather(locationId, latitude, longitude),
                this.weatherProviderService.getForecast(locationId, latitude, longitude, 7),
                this.weatherProviderService.getAlerts(locationId, latitude, longitude),
            ]);

            // Store in database for historical tracking
            const recordPromises = [];

            if (currentWeather) {
                recordPromises.push(this.weatherRecordService.create(currentWeather));
            }

            if (forecastData.length > 0) {
                recordPromises.push(this.weatherRecordService.bulkCreate(forecastData));
            }

            if (alertData) {
                recordPromises.push(this.weatherRecordService.create(alertData));
            }

            await Promise.all(recordPromises);

            // Transform data for response
            const weatherSummary: WeatherSummary = {
                current: currentWeather || null,
                forecast: {
                    daily: this.transformToDailyForecast(forecastData, false),
                    hourly: this.transformToHourlyForecast(forecastData, 24),
                },
                alerts: alertData?.alerts || [],
                lastUpdated: new Date(),
                source: this.configService.get<string>('weather.provider', 'unknown'),
            };

            const endTime = Date.now();
            this.logger.debug(`Fetched comprehensive weather data in ${endTime - startTime}ms`);

            return weatherSummary;
        } catch (error) {
            this.logger.error(`Failed to fetch comprehensive weather data:`, error);
            throw error;
        }
    }

    private transformToHourlyForecast(
        forecastRecords: CreateWeatherRecord[],
        maxHours: number,
    ): HourlyForecast[] {
        return forecastRecords
            .slice(0, maxHours)
            .map(record => ({
                timestamp: record.timestamp,
                temperature: record.temperature?.current || 0,
                humidity: record.humidity || 0,
                precipitation: record.precipitation?.probability || 0,
                windSpeed: record.wind?.speed || 0,
                condition: record.condition?.description || 'Unknown',
            }));
    }

    private transformToDailyForecast(
        forecastRecords: CreateWeatherRecord[],
        includeHourly: boolean,
    ): DailyForecast[] {
        // Group forecast records by date
        const dailyGroups = new Map<string, CreateWeatherRecord[]>();

        forecastRecords.forEach(record => {
            const dateKey = record.timestamp.toISOString().split('T')[0];
            if (!dailyGroups.has(dateKey)) {
                dailyGroups.set(dateKey, []);
            }
            dailyGroups.get(dateKey)!.push(record);
        });

        // Transform each day's data
        return Array.from(dailyGroups.entries()).map(([dateKey, records]) => {
            const temperatures = records
                .map(r => r.temperature?.current)
                .filter(t => t !== undefined) as number[];

            const humidities = records
                .map(r => r.humidity)
                .filter(h => h !== undefined) as number[];

            const precipitations = records
                .map(r => r.precipitation?.probability || 0);

            const windSpeeds = records
                .map(r => r.wind?.speed)
                .filter(w => w !== undefined) as number[];

            const dailyForecast: DailyForecast = {
                date: new Date(dateKey),
                temperatureMin: Math.min(...temperatures),
                temperatureMax: Math.max(...temperatures),
                humidity: humidities.length > 0 ? humidities.reduce((a, b) => a + b) / humidities.length : 0,
                precipitation: Math.max(...precipitations),
                windSpeed: windSpeeds.length > 0 ? windSpeeds.reduce((a, b) => a + b) / windSpeeds.length : 0,
                condition: records[0]?.condition?.description || 'Unknown',
            };

            if (includeHourly) {
                dailyForecast.hourlyData = this.transformToHourlyForecast(records, 24);
            }

            return dailyForecast;
        });
    }

    private isCacheValid(cached: WeatherSummary, maxAge?: number): boolean {
        // Check if current weather data exists
        if (!cached.current) {
            this.logger.debug('Cache invalid: current weather is null');
            return false;
        }

        // Check age if maxAge is specified
        if (!maxAge) return true;

        const age = (Date.now() - cached.lastUpdated.getTime()) / 1000;
        const isValid = age < maxAge;
        
        if (!isValid) {
            this.logger.debug(`Cache invalid: age ${age}s exceeds maxAge ${maxAge}s`);
        }
        
        return isValid;
    }
}