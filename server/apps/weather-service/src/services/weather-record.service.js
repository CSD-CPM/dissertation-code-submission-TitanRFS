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
Object.defineProperty(exports, "__esModule", { value: true });
exports.WeatherRecordService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const cache_manager_1 = require("@nestjs/cache-manager");
const weather_record_entity_1 = require("../entities/weather-record.entity");
let WeatherRecordService = class WeatherRecordService {
    weatherRecordModel;
    cacheManager;
    constructor(weatherRecordModel, cacheManager) {
        this.weatherRecordModel = weatherRecordModel;
        this.cacheManager = cacheManager;
    }
    async create(createWeatherRecordData) {
        const weatherRecord = new this.weatherRecordModel(createWeatherRecordData);
        const savedWeatherRecord = await weatherRecord.save();
        // Clear location-based cache
        await this.clearLocationCache(savedWeatherRecord.locationId, savedWeatherRecord.dataType);
        return savedWeatherRecord;
    }
    async findAll(page = 1, limit = 10, dataType, provider, locationId) {
        const filter = {};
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
    async findOne(id) {
        const weatherRecord = await this.weatherRecordModel.findById(id).exec();
        if (!weatherRecord) {
            throw new common_1.NotFoundException(`Weather record with ID ${id} not found`);
        }
        return weatherRecord;
    }
    async findByLocation(locationId, dataType, limit = 10) {
        const cacheKey = `weather-${locationId}-${dataType}-${limit}`;
        let weatherRecords = await this.cacheManager.get(cacheKey);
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
    async findCurrentWeather(locationId) {
        const cacheKey = `current-weather-${locationId}`;
        let currentWeather = await this.cacheManager.get(cacheKey);
        if (!currentWeather) {
            currentWeather = await this.weatherRecordModel
                .findOne({
                locationId,
                dataType: weather_record_entity_1.WeatherDataType.CURRENT,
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
    async findForecast(locationId, days = 5) {
        const cacheKey = `forecast-${locationId}-${days}`;
        let forecast = await this.cacheManager.get(cacheKey);
        if (!forecast) {
            const startDate = new Date();
            const endDate = new Date();
            endDate.setDate(endDate.getDate() + days);
            forecast = await this.weatherRecordModel
                .find({
                locationId,
                dataType: weather_record_entity_1.WeatherDataType.FORECAST,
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
    async findHistorical(locationId, startDate, endDate) {
        const cacheKey = `historical-${locationId}-${startDate.getTime()}-${endDate.getTime()}`;
        let historical = await this.cacheManager.get(cacheKey);
        if (!historical) {
            historical = await this.weatherRecordModel
                .find({
                locationId,
                dataType: weather_record_entity_1.WeatherDataType.HISTORICAL,
                timestamp: { $gte: startDate, $lte: endDate },
            })
                .sort({ timestamp: 1 })
                .exec();
            // Cache historical data for longer since it doesn't change
            await this.cacheManager.set(cacheKey, historical, 86400); // 24 hours
        }
        return historical;
    }
    async findActiveAlerts(locationId) {
        const cacheKey = `alerts-${locationId}`;
        let alerts = await this.cacheManager.get(cacheKey);
        if (!alerts) {
            const now = new Date();
            alerts = await this.weatherRecordModel
                .find({
                locationId,
                dataType: weather_record_entity_1.WeatherDataType.ALERTS,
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
    async findByCoordinates(latitude, longitude, dataType, radius = 10) {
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
    async bulkCreate(weatherRecords) {
        const createdRecords = await this.weatherRecordModel.insertMany(weatherRecords);
        // Clear caches for affected locations
        const locationIds = [...new Set(weatherRecords.map(record => record.locationId))];
        for (const locationId of locationIds) {
            await this.clearLocationCache(locationId);
        }
        return createdRecords;
    }
    async remove(id) {
        const weatherRecord = await this.findOne(id);
        await this.weatherRecordModel.findByIdAndDelete(id).exec();
        // Clear cache
        await this.clearLocationCache(weatherRecord.locationId, weatherRecord.dataType);
    }
    async removeExpired() {
        const result = await this.weatherRecordModel.deleteMany({
            expiresAt: { $lt: new Date() },
        });
        return { deletedCount: result.deletedCount };
    }
    async getWeatherStats() {
        const [totalRecords, typeStats, providerStats, recentRecords, expiredRecords,] = await Promise.all([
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
        const recordsByType = {};
        const recordsByProvider = {};
        // Initialize with zeros
        Object.values(weather_record_entity_1.WeatherDataType).forEach(type => {
            recordsByType[type] = 0;
        });
        Object.values(weather_record_entity_1.WeatherProvider).forEach(provider => {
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
    async clearLocationCache(locationId, dataType) {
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
    getCacheTTL(dataType) {
        switch (dataType) {
            case weather_record_entity_1.WeatherDataType.CURRENT:
                return 600; // 10 minutes
            case weather_record_entity_1.WeatherDataType.FORECAST:
                return 3600; // 1 hour
            case weather_record_entity_1.WeatherDataType.ALERTS:
                return 300; // 5 minutes
            case weather_record_entity_1.WeatherDataType.HISTORICAL:
                return 86400; // 24 hours
            default:
                return 1800; // 30 minutes
        }
    }
};
exports.WeatherRecordService = WeatherRecordService;
exports.WeatherRecordService = WeatherRecordService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(weather_record_entity_1.WeatherRecord.name)),
    __param(1, (0, common_1.Inject)(cache_manager_1.CACHE_MANAGER)),
    __metadata("design:paramtypes", [mongoose_2.Model, Object])
], WeatherRecordService);
//# sourceMappingURL=weather-record.service.js.map