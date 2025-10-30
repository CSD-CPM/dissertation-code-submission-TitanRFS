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
exports.LocationLinkController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const location_link_service_1 = require("../services/location-link.service");
let LocationLinkController = class LocationLinkController {
    locationLinkService;
    constructor(locationLinkService) {
        this.locationLinkService = locationLinkService;
    }
    async create(createLocationLinkDto) {
        try {
            const locationLink = await this.locationLinkService.create(createLocationLinkDto);
            return {
                success: true,
                data: locationLink,
                message: 'Location link created successfully',
            };
        }
        catch (error) {
            throw new common_1.HttpException({
                success: false,
                message: error.message,
                error: 'CREATION_FAILED',
            }, error.status || common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async bulkCreate(bulkLocationLinkDto) {
        try {
            const locationLinks = await this.locationLinkService.bulkCreate(bulkLocationLinkDto.locations);
            return {
                success: true,
                data: locationLinks,
                message: `${locationLinks.length} location links created successfully`,
            };
        }
        catch (error) {
            throw new common_1.HttpException({
                success: false,
                message: error.message,
                error: 'BULK_CREATION_FAILED',
            }, error.status || common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async findAll(tenantId, page = 1, limit = 10, isActive) {
        try {
            const isActiveFilter = isActive !== undefined ? isActive === 'true' : undefined;
            const result = await this.locationLinkService.findAll(tenantId, page, limit, isActiveFilter);
            return {
                success: true,
                data: result.data,
                pagination: {
                    page: result.page,
                    limit: result.limit,
                    total: result.total,
                    pages: Math.ceil(result.total / result.limit),
                },
                message: 'Location links retrieved successfully',
            };
        }
        catch (error) {
            throw new common_1.HttpException({
                success: false,
                message: error.message,
                error: 'RETRIEVAL_FAILED',
            }, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async findNearby(query) {
        try {
            const locationLinks = await this.locationLinkService.findNearby(query);
            return {
                success: true,
                data: locationLinks,
                message: `Found ${locationLinks.length} location links within ${query.radius}km`,
            };
        }
        catch (error) {
            throw new common_1.HttpException({
                success: false,
                message: error.message,
                error: 'SEARCH_FAILED',
            }, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async getStats(tenantId) {
        try {
            const stats = await this.locationLinkService.getLocationStats(tenantId);
            return {
                success: true,
                data: stats,
                message: 'Location statistics retrieved successfully',
            };
        }
        catch (error) {
            throw new common_1.HttpException({
                success: false,
                message: error.message,
                error: 'STATS_FAILED',
            }, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async findByFieldId(fieldId) {
        try {
            const locationLink = await this.locationLinkService.findByFieldId(fieldId);
            return {
                success: true,
                data: locationLink,
                message: 'Location link retrieved successfully',
            };
        }
        catch (error) {
            throw new common_1.HttpException({
                success: false,
                message: error.message,
                error: 'NOT_FOUND',
            }, error.status || common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async findByTenantId(tenantId) {
        try {
            const locationLinks = await this.locationLinkService.findByTenantId(tenantId);
            return {
                success: true,
                data: locationLinks,
                message: `Retrieved ${locationLinks.length} location links`,
            };
        }
        catch (error) {
            throw new common_1.HttpException({
                success: false,
                message: error.message,
                error: 'RETRIEVAL_FAILED',
            }, common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async findOne(id) {
        try {
            const locationLink = await this.locationLinkService.findOne(id);
            return {
                success: true,
                data: locationLink,
                message: 'Location link retrieved successfully',
            };
        }
        catch (error) {
            throw new common_1.HttpException({
                success: false,
                message: error.message,
                error: 'NOT_FOUND',
            }, error.status || common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async update(id, updateLocationLinkDto) {
        try {
            const locationLink = await this.locationLinkService.update(id, updateLocationLinkDto);
            return {
                success: true,
                data: locationLink,
                message: 'Location link updated successfully',
            };
        }
        catch (error) {
            throw new common_1.HttpException({
                success: false,
                message: error.message,
                error: 'UPDATE_FAILED',
            }, error.status || common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async remove(id) {
        try {
            await this.locationLinkService.remove(id);
            return {
                success: true,
                message: 'Location link deleted successfully',
            };
        }
        catch (error) {
            throw new common_1.HttpException({
                success: false,
                message: error.message,
                error: 'DELETION_FAILED',
            }, error.status || common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
    async updateWeatherTimestamp(id) {
        try {
            await this.locationLinkService.updateWeatherTimestamp(id);
            return {
                success: true,
                message: 'Weather timestamp updated successfully',
            };
        }
        catch (error) {
            throw new common_1.HttpException({
                success: false,
                message: error.message,
                error: 'UPDATE_FAILED',
            }, error.status || common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
};
exports.LocationLinkController = LocationLinkController;
__decorate([
    (0, common_1.Post)(),
    (0, swagger_1.ApiOperation)({ summary: 'Create a new location link' }),
    (0, swagger_1.ApiResponse)({ status: 201, description: 'Location link created successfully' }),
    (0, swagger_1.ApiResponse)({ status: 409, description: 'Location link already exists for this field' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], LocationLinkController.prototype, "create", null);
__decorate([
    (0, common_1.Post)('bulk'),
    (0, swagger_1.ApiOperation)({ summary: 'Create multiple location links' }),
    (0, swagger_1.ApiResponse)({ status: 201, description: 'Location links created successfully' }),
    (0, swagger_1.ApiResponse)({ status: 409, description: 'Some location links already exist' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], LocationLinkController.prototype, "bulkCreate", null);
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({ summary: 'Get all location links for a tenant' }),
    (0, swagger_1.ApiQuery)({ name: 'tenantId', required: true, description: 'Tenant ID' }),
    (0, swagger_1.ApiQuery)({ name: 'page', required: false, description: 'Page number' }),
    (0, swagger_1.ApiQuery)({ name: 'limit', required: false, description: 'Items per page' }),
    (0, swagger_1.ApiQuery)({ name: 'isActive', required: false, description: 'Filter by active status' }),
    __param(0, (0, common_1.Query)('tenantId')),
    __param(1, (0, common_1.Query)('page', new common_1.ParseIntPipe({ optional: true }))),
    __param(2, (0, common_1.Query)('limit', new common_1.ParseIntPipe({ optional: true }))),
    __param(3, (0, common_1.Query)('isActive')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Number, Number, String]),
    __metadata("design:returntype", Promise)
], LocationLinkController.prototype, "findAll", null);
__decorate([
    (0, common_1.Get)('nearby'),
    (0, swagger_1.ApiOperation)({ summary: 'Find location links near coordinates' }),
    (0, swagger_1.ApiQuery)({ name: 'latitude', required: true, description: 'Latitude' }),
    (0, swagger_1.ApiQuery)({ name: 'longitude', required: true, description: 'Longitude' }),
    (0, swagger_1.ApiQuery)({ name: 'radius', required: false, description: 'Search radius in km' }),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], LocationLinkController.prototype, "findNearby", null);
__decorate([
    (0, common_1.Get)('stats/:tenantId'),
    (0, swagger_1.ApiOperation)({ summary: 'Get location statistics for a tenant' }),
    __param(0, (0, common_1.Param)('tenantId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], LocationLinkController.prototype, "getStats", null);
__decorate([
    (0, common_1.Get)('field/:fieldId'),
    (0, swagger_1.ApiOperation)({ summary: 'Get location link by field ID' }),
    __param(0, (0, common_1.Param)('fieldId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], LocationLinkController.prototype, "findByFieldId", null);
__decorate([
    (0, common_1.Get)('tenant/:tenantId'),
    (0, swagger_1.ApiOperation)({ summary: 'Get all location links for a tenant' }),
    __param(0, (0, common_1.Param)('tenantId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], LocationLinkController.prototype, "findByTenantId", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, swagger_1.ApiOperation)({ summary: 'Get location link by ID' }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], LocationLinkController.prototype, "findOne", null);
__decorate([
    (0, common_1.Patch)(':id'),
    (0, swagger_1.ApiOperation)({ summary: 'Update location link' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Location link updated successfully' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], LocationLinkController.prototype, "update", null);
__decorate([
    (0, common_1.Delete)(':id'),
    (0, swagger_1.ApiOperation)({ summary: 'Delete location link' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Location link deleted successfully' }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], LocationLinkController.prototype, "remove", null);
__decorate([
    (0, common_1.Patch)(':id/weather-update'),
    (0, swagger_1.ApiOperation)({ summary: 'Update weather timestamp for location link' }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], LocationLinkController.prototype, "updateWeatherTimestamp", null);
exports.LocationLinkController = LocationLinkController = __decorate([
    (0, swagger_1.ApiTags)('location-links'),
    (0, common_1.Controller)('location-links'),
    __metadata("design:paramtypes", [location_link_service_1.LocationLinkService])
], LocationLinkController);
//# sourceMappingURL=location-link.controller.js.map