import { Injectable, NotFoundException, ConflictException, Inject } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { LocationLink } from '../entities/location-link.entity';
import { CreateLocationLink, UpdateLocationLink, LocationQuery } from '../schemas/location-link.schema';

@Injectable()
export class LocationLinkService {
    constructor(
        @InjectModel(LocationLink.name) private locationLinkModel: Model<LocationLink>,
        @Inject(CACHE_MANAGER) private cacheManager: Cache,
    ) { }

    async create(createLocationLinkData: CreateLocationLink): Promise<LocationLink> {
        // Check if location link already exists for this field
        const existingLink = await this.locationLinkModel.findOne({
            fieldId: createLocationLinkData.fieldId,
            tenantId: createLocationLinkData.tenantId,
        });

        if (existingLink) {
            throw new ConflictException('Location link already exists for this field');
        }

        const locationLink = new this.locationLinkModel(createLocationLinkData);
        const savedLocationLink = await locationLink.save();

        // Clear cache
        await this.cacheManager.del(`location-link-field-${savedLocationLink.fieldId}`);
        await this.cacheManager.del(`location-links-tenant-${savedLocationLink.tenantId}`);

        return savedLocationLink;
    }

    async findAll(
        tenantId: string,
        page: number = 1,
        limit: number = 10,
        isActive?: boolean,
    ): Promise<{ data: LocationLink[]; total: number; page: number; limit: number }> {
        const filter: any = { tenantId };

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

    async findOne(id: string): Promise<LocationLink> {
        const locationLink = await this.locationLinkModel.findById(id).exec();

        if (!locationLink) {
            throw new NotFoundException(`Location link with ID ${id} not found`);
        }

        return locationLink;
    }

    async findByFieldId(fieldId: string): Promise<LocationLink> {
        const cacheKey = `location-link-field-${fieldId}`;
        let locationLink = await this.cacheManager.get<LocationLink>(cacheKey);

        if (!locationLink) {
            locationLink = await this.locationLinkModel.findOne({ fieldId }).exec();

            if (!locationLink) {
                throw new NotFoundException(`Location link for field ${fieldId} not found`);
            }

            await this.cacheManager.set(cacheKey, locationLink, 300); // 5 minutes
        }

        return locationLink;
    }

    async findByTenantId(tenantId: string): Promise<LocationLink[]> {
        const cacheKey = `location-links-tenant-${tenantId}`;
        let locationLinks = await this.cacheManager.get<LocationLink[]>(cacheKey);

        if (!locationLinks) {
            locationLinks = await this.locationLinkModel
                .find({ tenantId, isActive: true })
                .sort({ createdAt: -1 })
                .exec();

            await this.cacheManager.set(cacheKey, locationLinks, 300); // 5 minutes
        }

        return locationLinks;
    }

    async findNearby(query: LocationQuery): Promise<LocationLink[]> {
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

    async update(id: string, updateLocationLinkData: UpdateLocationLink): Promise<LocationLink> {
        const locationLink = await this.findOne(id);

        const updatedLocationLink = await this.locationLinkModel
            .findByIdAndUpdate(id, updateLocationLinkData, { new: true })
            .exec();

        // Clear cache
        await this.cacheManager.del(`location-link-field-${locationLink.fieldId}`);
        await this.cacheManager.del(`location-links-tenant-${locationLink.tenantId}`);

        return updatedLocationLink;
    }

    async remove(id: string): Promise<void> {
        const locationLink = await this.findOne(id);
        await this.locationLinkModel.findByIdAndDelete(id).exec();

        // Clear cache
        await this.cacheManager.del(`location-link-field-${locationLink.fieldId}`);
        await this.cacheManager.del(`location-links-tenant-${locationLink.tenantId}`);
    }

    async updateWeatherTimestamp(id: string): Promise<void> {
        await this.locationLinkModel
            .findByIdAndUpdate(id, { lastWeatherUpdate: new Date() })
            .exec();

        // Clear cache
        const locationLink = await this.findOne(id);
        await this.cacheManager.del(`location-link-field-${locationLink.fieldId}`);
        await this.cacheManager.del(`location-links-tenant-${locationLink.tenantId}`);
    }

    async bulkCreate(locations: CreateLocationLink[]): Promise<LocationLink[]> {
        // Check for duplicates
        const fieldIds = locations.map(loc => loc.fieldId);
        const existingLinks = await this.locationLinkModel
            .find({ fieldId: { $in: fieldIds } })
            .exec();

        if (existingLinks.length > 0) {
            const existingFieldIds = existingLinks.map(link => link.fieldId);
            throw new ConflictException(
                `Location links already exist for fields: ${existingFieldIds.join(', ')}`
            );
        }

        const createdLinks = await this.locationLinkModel.insertMany(locations);

        // Clear relevant caches
        const tenantIds = [...new Set(locations.map(loc => loc.tenantId))];
        for (const tenantId of tenantIds) {
            await this.cacheManager.del(`location-links-tenant-${tenantId}`);
        }

        return createdLinks as LocationLink[];
    }

    async getLocationStats(tenantId: string): Promise<{
        totalLocations: number;
        activeLocations: number;
        locationsByCountry: Record<string, number>;
        recentlyUpdated: number;
    }> {
        const [
            totalLocations,
            activeLocations,
            countryStats,
            recentlyUpdated,
        ] = await Promise.all([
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
}