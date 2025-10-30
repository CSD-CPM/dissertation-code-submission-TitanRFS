import { Injectable, NotFoundException, Inject } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { WeatherRecord, WeatherDataType, WeatherProvider } from '../entities/weather-record.entity';
import { CreateWeatherRecord, WeatherQuery, ForecastQuery, HistoricalQuery } from '../schemas/weather-record.schema';

@Injectable()
export class WeatherRecordService {
    constructor(
        @InjectModel(WeatherRecord.name) private weatherRecordModel: Model<WeatherRecord>,
        @Inject(CACHE_MANAGER) private cacheManager: Cache,
    ) { }

    async create(createWeatherRecordData: CreateWeatherRecord): Promise<WeatherRecord> {
        const weatherRecord = new this.weatherRecordModel(createWeatherRecordData);
        const savedWeatherRecord = await weatherRecord.save();

        // Clear location-based cache
        await this.clearLocationCache(savedWeatherRecord.locationId, savedWeatherRecord.dataType);

        return savedWeatherRecord;
    }

    async findAll(
        page: number = 1,
        limit: number = 10,
        dataType?: WeatherDataType,
        provider?: WeatherProvider,
        locationId?: string,
    ): Promise<{ data: WeatherRecord[]; total: number; page: number; limit: number }> {
        const filter: any = {};

        if (dataType) {
            filter.dataType = dataType;
        }

        if (provider) {
            filter.provider = provider;
        }

        if (locationId) {
            filter.locationId = locationId;
        }

        const [data, total] = await Promise.all([
            this.weatherRecordModel
                .find(filter)
                .sort({ timestamp: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .exec(),
            this.weatherRecordModel.countDocuments(filter),
        ]);

        return { data, total, page, limit };
    }

    async findOne(id: string): Promise<WeatherRecord> {
        const weatherRecord = await this.weatherRecordModel.findById(id).exec();

        if (!weatherRecord) {
            throw new NotFoundException(`Weather record with ID ${id} not found`);
        }

        return weatherRecord;
    }

    async findByLocation(
        locationId: string,
        dataType: WeatherDataType,
        limit: number = 10,
    ): Promise<WeatherRecord[]> {
        const cacheKey = `weather-${locationId}-${dataType}-${limit}`;
        let weatherRecords = await this.cacheManager.get<WeatherRecord[]>(cacheKey);

        if (!weatherRecords) {
            weatherRecords = await this.weatherRecordModel
                .find({ locationId, dataType })
                .sort({ timestamp: -1 })
                .limit(limit)
                .exec();

            // Cache for different durations based on data type
            const ttl = this.getCacheTTL(dataType);
            await this.cacheManager.set(cacheKey, weatherRecords, ttl);
        }

        return weatherRecords;
    }

    async findCurrentWeather(locationId: string): Promise<WeatherRecord | null> {
        const cacheKey = `current-weather-${locationId}`;
        let currentWeather = await this.cacheManager.get<WeatherRecord>(cacheKey);

        if (!currentWeather) {
            currentWeather = await this.weatherRecordModel
                .findOne({
                    locationId,
                    dataType: WeatherDataType.CURRENT,
                    expiresAt: { $gt: new Date() },
                })
                .sort({ timestamp: -1 })
                .exec();

            if (currentWeather) {
                await this.cacheManager.set(cacheKey, currentWeather, 600); // 10 minutes
            }
        }

        return currentWeather;
    }

    async findForecast(
        locationId: string,
        days: number = 5,
    ): Promise<WeatherRecord[]> {
        const cacheKey = `forecast-${locationId}-${days}`;
        let forecast = await this.cacheManager.get<WeatherRecord[]>(cacheKey);

        if (!forecast) {
            const startDate = new Date();
            const endDate = new Date();
            endDate.setDate(endDate.getDate() + days);

            forecast = await this.weatherRecordModel
                .find({
                    locationId,
                    dataType: WeatherDataType.FORECAST,
                    timestamp: { $gte: startDate, $lte: endDate },
                    expiresAt: { $gt: new Date() },
                })
                .sort({ timestamp: 1 })
                .exec();

            if (forecast.length > 0) {
                await this.cacheManager.set(cacheKey, forecast, 3600); // 1 hour
            }
        }

        return forecast;
    }

    async findHistorical(
        locationId: string,
        startDate: Date,
        endDate: Date,
    ): Promise<WeatherRecord[]> {
        const cacheKey = `historical-${locationId}-${startDate.getTime()}-${endDate.getTime()}`;
        let historical = await this.cacheManager.get<WeatherRecord[]>(cacheKey);

        if (!historical) {
            historical = await this.weatherRecordModel
                .find({
                    locationId,
                    dataType: WeatherDataType.HISTORICAL,
                    timestamp: { $gte: startDate, $lte: endDate },
                })
                .sort({ timestamp: 1 })
                .exec();

            // Cache historical data for longer since it doesn't change
            await this.cacheManager.set(cacheKey, historical, 86400); // 24 hours
        }

        return historical;
    }

    async findActiveAlerts(locationId: string): Promise<WeatherRecord[]> {
        const cacheKey = `alerts-${locationId}`;
        let alerts = await this.cacheManager.get<WeatherRecord[]>(cacheKey);

        if (!alerts) {
            const now = new Date();
            alerts = await this.weatherRecordModel
                .find({
                    locationId,
                    dataType: WeatherDataType.ALERTS,
                    'alerts.start': { $lte: now },
                    'alerts.end': { $gte: now },
                    expiresAt: { $gt: new Date() },
                })
                .sort({ timestamp: -1 })
                .exec();

            if (alerts.length > 0) {
                await this.cacheManager.set(cacheKey, alerts, 300); // 5 minutes
            }
        }

        return alerts;
    }

    async findByCoordinates(
        latitude: number,
        longitude: number,
        dataType: WeatherDataType,
        radius: number = 10, // km
    ): Promise<WeatherRecord[]> {
        // Convert radius from km to degrees (approximate)
        const radiusInDegrees = radius / 111; // 1 degree ≈ 111 km

        return this.weatherRecordModel
            .find({
                dataType,
                latitude: {
                    $gte: latitude - radiusInDegrees,
                    $lte: latitude + radiusInDegrees,
                },
                longitude: {
                    $gte: longitude - radiusInDegrees,
                    $lte: longitude + radiusInDegrees,
                },
                expiresAt: { $gt: new Date() },
            })
            .sort({ timestamp: -1 })
            .exec();
    }

    async bulkCreate(weatherRecords: CreateWeatherRecord[]): Promise<WeatherRecord[]> {
        const createdRecords = await this.weatherRecordModel.insertMany(weatherRecords);

        // Clear caches for affected locations
        const locationIds = [...new Set(weatherRecords.map(record => record.locationId))];
        for (const locationId of locationIds) {
            await this.clearLocationCache(locationId);
        }

        return createdRecords as WeatherRecord[];
    }

    async remove(id: string): Promise<void> {
        const weatherRecord = await this.findOne(id);
        await this.weatherRecordModel.findByIdAndDelete(id).exec();

        // Clear cache
        await this.clearLocationCache(weatherRecord.locationId, weatherRecord.dataType);
    }

    async removeExpired(): Promise<{ deletedCount: number }> {
        const result = await this.weatherRecordModel.deleteMany({
            expiresAt: { $lt: new Date() },
        });

        return { deletedCount: result.deletedCount };
    }

    async getWeatherStats(): Promise<{
        totalRecords: number;
        recordsByType: Record<WeatherDataType, number>;
        recordsByProvider: Record<WeatherProvider, number>;
        recentRecords: number;
        expiredRecords: number;
    }> {
        const [
            totalRecords,
            typeStats,
            providerStats,
            recentRecords,
            expiredRecords,
        ] = await Promise.all([
            this.weatherRecordModel.countDocuments(),
            this.weatherRecordModel.aggregate([
                { $group: { _id: '$dataType', count: { $sum: 1 } } },
            ]),
            this.weatherRecordModel.aggregate([
                { $group: { _id: '$provider', count: { $sum: 1 } } },
            ]),
            this.weatherRecordModel.countDocuments({
                fetchedAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }, // Last 24 hours
            }),
            this.weatherRecordModel.countDocuments({
                expiresAt: { $lt: new Date() },
            }),
        ]);

        const recordsByType = {} as Record<WeatherDataType, number>;
        const recordsByProvider = {} as Record<WeatherProvider, number>;

        // Initialize with zeros
        Object.values(WeatherDataType).forEach(type => {
            recordsByType[type] = 0;
        });
        Object.values(WeatherProvider).forEach(provider => {
            recordsByProvider[provider] = 0;
        });

        // Fill with actual counts
        typeStats.forEach(stat => {
            recordsByType[stat._id] = stat.count;
        });
        providerStats.forEach(stat => {
            recordsByProvider[stat._id] = stat.count;
        });

        return {
            totalRecords,
            recordsByType,
            recordsByProvider,
            recentRecords,
            expiredRecords,
        };
    }

    private async clearLocationCache(locationId: string, dataType?: WeatherDataType): Promise<void> {
        const patterns = [
            `weather-${locationId}-*`,
            `current-weather-${locationId}`,
            `forecast-${locationId}-*`,
            `alerts-${locationId}`,
        ];

        if (dataType) {
            patterns.push(`weather-${locationId}-${dataType}-*`);
        }

        // Note: This is a simplified cache clearing. In production, you might want
        // to use Redis SCAN with patterns or maintain a list of cache keys
        for (const pattern of patterns) {
            await this.cacheManager.del(pattern);
        }
    }

    private getCacheTTL(dataType: WeatherDataType): number {
        switch (dataType) {
            case WeatherDataType.CURRENT:
                return 600; // 10 minutes
            case WeatherDataType.FORECAST:
                return 3600; // 1 hour
            case WeatherDataType.ALERTS:
                return 300; // 5 minutes
            case WeatherDataType.HISTORICAL:
                return 86400; // 24 hours
            default:
                return 1800; // 30 minutes
        }
    }
}