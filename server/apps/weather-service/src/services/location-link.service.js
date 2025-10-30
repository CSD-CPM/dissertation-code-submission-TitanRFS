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
exports.LocationLinkService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const cache_manager_1 = require("@nestjs/cache-manager");
const location_link_entity_1 = require("../entities/location-link.entity");
let LocationLinkService = class LocationLinkService {
    locationLinkModel;
    cacheManager;
    constructor(locationLinkModel, cacheManager) {
        this.locationLinkModel = locationLinkModel;
        this.cacheManager = cacheManager;
    }
    async create(createLocationLinkData) {
        // Check if location link already exists for this field
        const existingLink = await this.locationLinkModel.findOne({
            fieldId: createLocationLinkData.fieldId,
            tenantId: createLocationLinkData.tenantId,
        });
        if (existingLink) {
            throw new common_1.ConflictException('Location link already exists for this field');
        }
        const locationLink = new this.locationLinkModel(createLocationLinkData);
        const savedLocationLink = await locationLink.save();
        // Clear cache
        await this.cacheManager.del(`location-link-field-${savedLocationLink.fieldId}`);
        await this.cacheManager.del(`location-links-tenant-${savedLocationLink.tenantId}`);
        return savedLocationLink;
    }
    async findAll(tenantId, page = 1, limit = 10, isActive) {
        const filter = { tenantId };
        if (isActive !== undefined) {
            filter.isActive = isActive;
        }
        const [data, total] = await Promise.all([
            this.locationLinkModel
                .find(filter)
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .exec(),
            this.locationLinkModel.countDocuments(filter),
        ]);
        return { data, total, page, limit };
    }
    async findOne(id) {
        const locationLink = await this.locationLinkModel.findById(id).exec();
        if (!locationLink) {
            throw new common_1.NotFoundException(`Location link with ID ${id} not found`);
        }
        return locationLink;
    }
    async findByFieldId(fieldId) {
        const cacheKey = `location-link-field-${fieldId}`;
        let locationLink = await this.cacheManager.get(cacheKey);
        if (!locationLink) {
            locationLink = await this.locationLinkModel.findOne({ fieldId }).exec();
            if (!locationLink) {
                throw new common_1.NotFoundException(`Location link for field ${fieldId} not found`);
            }
            await this.cacheManager.set(cacheKey, locationLink, 300); // 5 minutes
        }
        return locationLink;
    }
    async findByTenantId(tenantId) {
        const cacheKey = `location-links-tenant-${tenantId}`;
        let locationLinks = await this.cacheManager.get(cacheKey);
        if (!locationLinks) {
            locationLinks = await this.locationLinkModel
                .find({ tenantId, isActive: true })
                .sort({ createdAt: -1 })
                .exec();
            await this.cacheManager.set(cacheKey, locationLinks, 300); // 5 minutes
        }
        return locationLinks;
    }
    async findNearby(query) {
        const { latitude, longitude, radius } = query;
        // Convert radius from km to radians (Earth's radius ≈ 6371 km)
        const radiusInRadians = radius / 6371;
        return this.locationLinkModel
            .find({
            isActive: true,
            latitude: {
                $gte: latitude - (radiusInRadians * 180) / Math.PI,
                $lte: latitude + (radiusInRadians * 180) / Math.PI,
            },
            longitude: {
                $gte: longitude - (radiusInRadians * 180) / Math.PI / Math.cos((latitude * Math.PI) / 180),
                $lte: longitude + (radiusInRadians * 180) / Math.PI / Math.cos((latitude * Math.PI) / 180),
            },
        })
            .exec();
    }
    async update(id, updateLocationLinkData) {
        const locationLink = await this.findOne(id);
        const updatedLocationLink = await this.locationLinkModel
            .findByIdAndUpdate(id, updateLocationLinkData, { new: true })
            .exec();
        // Clear cache
        await this.cacheManager.del(`location-link-field-${locationLink.fieldId}`);
        await this.cacheManager.del(`location-links-tenant-${locationLink.tenantId}`);
        return updatedLocationLink;
    }
    async remove(id) {
        const locationLink = await this.findOne(id);
        await this.locationLinkModel.findByIdAndDelete(id).exec();
        // Clear cache
        await this.cacheManager.del(`location-link-field-${locationLink.fieldId}`);
        await this.cacheManager.del(`location-links-tenant-${locationLink.tenantId}`);
    }
    async updateWeatherTimestamp(id) {
        await this.locationLinkModel
            .findByIdAndUpdate(id, { lastWeatherUpdate: new Date() })
            .exec();
        // Clear cache
        const locationLink = await this.findOne(id);
        await this.cacheManager.del(`location-link-field-${locationLink.fieldId}`);
        await this.cacheManager.del(`location-links-tenant-${locationLink.tenantId}`);
    }
    async bulkCreate(locations) {
        // Check for duplicates
        const fieldIds = locations.map(loc => loc.fieldId);
        const existingLinks = await this.locationLinkModel
            .find({ fieldId: { $in: fieldIds } })
            .exec();
        if (existingLinks.length > 0) {
            const existingFieldIds = existingLinks.map(link => link.fieldId);
            throw new common_1.ConflictException(`Location links already exist for fields: ${existingFieldIds.join(', ')}`);
        }
        const createdLinks = await this.locationLinkModel.insertMany(locations);
        // Clear relevant caches
        const tenantIds = [...new Set(locations.map(loc => loc.tenantId))];
        for (const tenantId of tenantIds) {
            await this.cacheManager.del(`location-links-tenant-${tenantId}`);
        }
        return createdLinks;
    }
    async getLocationStats(tenantId) {
        const [totalLocations, activeLocations, countryStats, recentlyUpdated,] = await Promise.all([
            this.locationLinkModel.countDocuments({ tenantId }),
            this.locationLinkModel.countDocuments({ tenantId, isActive: true }),
            this.locationLinkModel.aggregate([
                { $match: { tenantId } },
                { $group: { _id: '$country', count: { $sum: 1 } } },
            ]),
            this.locationLinkModel.countDocuments({
                tenantId,
                lastWeatherUpdate: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }, // Last 24 hours
            }),
        ]);
        const locationsByCountry = {};
        countryStats.forEach(stat => {
            locationsByCountry[stat._id || 'Unknown'] = stat.count;
        });
        return {
            totalLocations,
            activeLocations,
            locationsByCountry,
            recentlyUpdated,
        };
    }
};
exports.LocationLinkService = LocationLinkService;
exports.LocationLinkService = LocationLinkService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(location_link_entity_1.LocationLink.name)),
    __param(1, (0, common_1.Inject)(cache_manager_1.CACHE_MANAGER)),
    __metadata("design:paramtypes", [mongoose_2.Model, Object])
], LocationLinkService);
//# sourceMappingURL=location-link.service.js.map