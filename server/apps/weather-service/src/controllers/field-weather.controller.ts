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
import { IsArray, IsString, IsOptional, IsBoolean } from 'class-validator';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiBody, ApiBearerAuth } from '@nestjs/swagger';
import { LocationLinkService } from '../services/location-link.service';
import { WeatherDataService } from '../services/weather-data.service';
import { CreateLocationLink } from '../schemas/location-link.schema';

class FieldWeatherAssociation {
    @IsString()
    fieldId: string;
    
    @IsString()
    fieldName: string;
    
    latitude: number;
    longitude: number;
    elevation?: number;
    timezone?: string;
    autoFetchWeather?: boolean;
}

class BulkFieldAssociation {
    @IsString()
    tenantId: string;
    
    @IsArray()
    associations: FieldWeatherAssociation[];
}

class WeatherSyncRequest {
    @IsArray()
    @IsString({ each: true })
    fieldIds: string[];
    
    @IsOptional()
    @IsBoolean()
    forceRefresh?: boolean;
}

@ApiTags('field-weather')
@ApiBearerAuth()
@Controller('field-weather')
export class FieldWeatherController {
    private readonly logger = new Logger(FieldWeatherController.name);

    constructor(
        private readonly locationLinkService: LocationLinkService,
        private readonly weatherDataService: WeatherDataService,
    ) { }

    @Post('associate')
    @ApiOperation({ summary: 'Associate a field with weather location and fetch initial data' })
    @ApiBody({ type: FieldWeatherAssociation })
    @ApiResponse({ status: 201, description: 'Field associated with weather location successfully' })
    async associateFieldWithWeather(@Body() association: FieldWeatherAssociation) {
        try {
            // Create location link
            const locationLinkData: CreateLocationLink = {
                fieldId: association.fieldId,
                fieldName: association.fieldName,
                tenantId: 'default', // This should come from authentication context
                latitude: association.latitude,
                longitude: association.longitude,
                elevation: association.elevation,
                timezone: association.timezone,
                isActive: true,
            };

            const locationLink = await this.locationLinkService.create(locationLinkData);

            // Optionally fetch initial weather data
            let initialWeatherData = null;
            if (association.autoFetchWeather !== false) {
                try {
                    initialWeatherData = await this.weatherDataService.getWeatherDataByField(
                        association.fieldId,
                        { forceRefresh: true },
                    );
                } catch (weatherError) {
                    this.logger.warn(`Failed to fetch initial weather data for field ${association.fieldId}:`, weatherError);
                }
            }

            return {
                success: true,
                data: {
                    locationLink,
                    initialWeatherData,
                },
                message: 'Field associated with weather location successfully',
            };
        } catch (error) {
            this.logger.error(`Failed to associate field ${association.fieldId} with weather:`, error);
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'FIELD_WEATHER_ASSOCIATION_FAILED',
                },
                error.status || HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Post('associate/bulk')
    @ApiOperation({ summary: 'Associate multiple fields with weather locations' })
    @ApiBody({ type: BulkFieldAssociation })
    @ApiResponse({ status: 201, description: 'Fields associated with weather locations successfully' })
    async bulkAssociateFieldsWithWeather(@Body() request: BulkFieldAssociation) {
        try {
            const locationLinks = request.associations.map(association => ({
                fieldId: association.fieldId,
                fieldName: association.fieldName,
                tenantId: request.tenantId,
                latitude: association.latitude,
                longitude: association.longitude,
                elevation: association.elevation,
                timezone: association.timezone,
                isActive: true,
            }));

            const createdLinks = await this.locationLinkService.bulkCreate(locationLinks);

            // Optionally fetch initial weather data for all fields
            const fieldIds = request.associations
                .filter(a => a.autoFetchWeather !== false)
                .map(a => a.fieldId);

            let initialWeatherData = {};
            if (fieldIds.length > 0) {
                try {
                    initialWeatherData = await this.weatherDataService.getBulkWeatherData(
                        fieldIds,
                        { forceRefresh: true },
                    );
                } catch (weatherError) {
                    this.logger.warn('Failed to fetch initial weather data for some fields:', weatherError);
                }
            }

            return {
                success: true,
                data: {
                    locationLinks: createdLinks,
                    initialWeatherData,
                },
                message: `${createdLinks.length} fields associated with weather locations successfully`,
            };
        } catch (error) {
            this.logger.error('Failed to bulk associate fields with weather:', error);
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'BULK_FIELD_WEATHER_ASSOCIATION_FAILED',
                },
                error.status || HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Get('field/:fieldId/summary')
    @ApiOperation({ summary: 'Get field weather summary with location info' })
    @ApiResponse({ status: 200, description: 'Field weather summary retrieved successfully' })
    async getFieldWeatherSummary(@Param('fieldId') fieldId: string) {
        try {
            // Get location link
            const locationLink = await this.locationLinkService.findByFieldId(fieldId);

            // Get weather data
            const weatherData = await this.weatherDataService.getWeatherDataByField(fieldId);

            return {
                success: true,
                data: {
                    field: {
                        id: locationLink.fieldId,
                        name: locationLink.fieldName,
                        coordinates: {
                            latitude: locationLink.latitude,
                            longitude: locationLink.longitude,
                            elevation: locationLink.elevation,
                        },
                        timezone: locationLink.timezone,
                        lastWeatherUpdate: locationLink.lastWeatherUpdate,
                    },
                    weather: weatherData,
                },
                message: 'Field weather summary retrieved successfully',
            };
        } catch (error) {
            this.logger.error(`Failed to get field weather summary for ${fieldId}:`, error);
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'FIELD_WEATHER_SUMMARY_FAILED',
                },
                error.status || HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Get('tenant/:tenantId/overview')
    @ApiOperation({ summary: 'Get weather overview for all fields in a tenant' })
    @ApiQuery({ name: 'includeInactive', required: false, description: 'Include inactive location links' })
    @ApiResponse({ status: 200, description: 'Tenant weather overview retrieved successfully' })
    async getTenantWeatherOverview(
        @Param('tenantId') tenantId: string,
        @Query('includeInactive') includeInactive?: boolean,
    ) {
        try {
            // Get all location links for tenant
            const locationLinks = await this.locationLinkService.findByTenantId(tenantId);

            // Filter active/inactive if needed
            const filteredLinks = includeInactive
                ? locationLinks
                : locationLinks.filter(link => link.isActive);

            // Get weather data for all fields
            const fieldIds = filteredLinks.map(link => link.fieldId);
            const weatherData = await this.weatherDataService.getBulkWeatherData(fieldIds);

            // Combine location and weather data
            const fieldOverviews = filteredLinks.map(link => ({
                field: {
                    id: link.fieldId,
                    name: link.fieldName,
                    coordinates: {
                        latitude: link.latitude,
                        longitude: link.longitude,
                        elevation: link.elevation,
                    },
                    timezone: link.timezone,
                    lastWeatherUpdate: link.lastWeatherUpdate,
                    isActive: link.isActive,
                },
                weather: weatherData[link.fieldId] || null,
                hasWeatherData: !!weatherData[link.fieldId],
            }));

            // Calculate summary statistics
            const totalFields = fieldOverviews.length;
            const fieldsWithWeather = fieldOverviews.filter(f => f.hasWeatherData).length;
            const activeFields = fieldOverviews.filter(f => f.field.isActive).length;

            return {
                success: true,
                data: {
                    overview: fieldOverviews,
                    summary: {
                        totalFields,
                        activeFields,
                        fieldsWithWeather,
                        weatherCoverage: totalFields > 0 ? (fieldsWithWeather / totalFields) * 100 : 0,
                    },
                },
                message: `Weather overview retrieved for ${totalFields} fields`,
            };
        } catch (error) {
            this.logger.error(`Failed to get tenant weather overview for ${tenantId}:`, error);
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'TENANT_WEATHER_OVERVIEW_FAILED',
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Post('sync')
    @ApiOperation({ summary: 'Synchronize weather data for multiple fields' })
    @ApiBody({ type: WeatherSyncRequest })
    @ApiResponse({ status: 200, description: 'Weather data synchronization completed' })
    async syncWeatherData(@Body() request: WeatherSyncRequest) {
        try {
            const startTime = Date.now();

            // Sync weather data for all requested fields
            const weatherData = await this.weatherDataService.getBulkWeatherData(
                request.fieldIds,
                { forceRefresh: request.forceRefresh || false },
            );

            const endTime = Date.now();
            const duration = endTime - startTime;

            const successCount = Object.keys(weatherData).length;
            const failureCount = request.fieldIds.length - successCount;

            return {
                success: true,
                data: {
                    weatherData,
                    syncResults: {
                        requested: request.fieldIds.length,
                        successful: successCount,
                        failed: failureCount,
                        duration: `${duration}ms`,
                    },
                },
                message: `Weather sync completed: ${successCount} successful, ${failureCount} failed`,
            };
        } catch (error) {
            this.logger.error('Failed to sync weather data:', error);
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'WEATHER_SYNC_FAILED',
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Get('field/:fieldId/alerts/active')
    @ApiOperation({ summary: 'Get active weather alerts for a field with location context' })
    @ApiResponse({ status: 200, description: 'Active weather alerts retrieved successfully' })
    async getActiveAlertsForField(@Param('fieldId') fieldId: string) {
        try {
            // Get location link for context
            const locationLink = await this.locationLinkService.findByFieldId(fieldId);

            // Get active alerts
            const alerts = await this.weatherDataService.getWeatherAlerts(fieldId);

            // Filter only active alerts
            const now = new Date();
            const activeAlerts = alerts.filter(alert =>
                new Date(alert.start) <= now && new Date(alert.end) >= now
            );

            return {
                success: true,
                data: {
                    field: {
                        id: locationLink.fieldId,
                        name: locationLink.fieldName,
                        coordinates: {
                            latitude: locationLink.latitude,
                            longitude: locationLink.longitude,
                        },
                    },
                    alerts: activeAlerts,
                    alertCount: activeAlerts.length,
                },
                message: `Retrieved ${activeAlerts.length} active weather alerts`,
            };
        } catch (error) {
            this.logger.error(`Failed to get active alerts for field ${fieldId}:`, error);
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'ACTIVE_ALERTS_FETCH_FAILED',
                },
                error.status || HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Get('nearby-weather')
    @ApiOperation({ summary: 'Get weather data for fields near specific coordinates' })
    @ApiQuery({ name: 'latitude', required: true, description: 'Latitude' })
    @ApiQuery({ name: 'longitude', required: true, description: 'Longitude' })
    @ApiQuery({ name: 'radius', required: false, description: 'Search radius in km (default: 10)' })
    @ApiResponse({ status: 200, description: 'Nearby weather data retrieved successfully' })
    async getNearbyWeatherData(
        @Query('latitude') latitude: number,
        @Query('longitude') longitude: number,
        @Query('radius', new ParseIntPipe({ optional: true })) radius: number = 10,
    ) {
        try {
            // Find nearby location links
            const nearbyLinks = await this.locationLinkService.findNearby({
                latitude,
                longitude,
                radius,
            });

            // Get weather data for nearby fields
            const fieldIds = nearbyLinks.map(link => link.fieldId);
            const weatherData = await this.weatherDataService.getBulkWeatherData(fieldIds);

            // Combine location and weather data with distance
            const nearbyWeatherData = nearbyLinks.map(link => {
                const distance = this.calculateDistance(
                    latitude,
                    longitude,
                    link.latitude,
                    link.longitude,
                );

                return {
                    field: {
                        id: link.fieldId,
                        name: link.fieldName,
                        coordinates: {
                            latitude: link.latitude,
                            longitude: link.longitude,
                        },
                        distance: Math.round(distance * 100) / 100, // Round to 2 decimal places
                    },
                    weather: weatherData[link.fieldId] || null,
                };
            });

            // Sort by distance
            nearbyWeatherData.sort((a, b) => a.field.distance - b.field.distance);

            return {
                success: true,
                data: {
                    searchLocation: { latitude, longitude, radius },
                    nearbyFields: nearbyWeatherData,
                    count: nearbyWeatherData.length,
                },
                message: `Found ${nearbyWeatherData.length} fields within ${radius}km`,
            };
        } catch (error) {
            this.logger.error(`Failed to get nearby weather data for ${latitude},${longitude}:`, error);
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'NEARBY_WEATHER_FETCH_FAILED',
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
        const R = 6371; // Earth's radius in kilometers
        const dLat = this.toRadians(lat2 - lat1);
        const dLon = this.toRadians(lon2 - lon1);

        const a =
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(this.toRadians(lat1)) * Math.cos(this.toRadians(lat2)) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);

        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }

    private toRadians(degrees: number): number {
        return degrees * (Math.PI / 180);
    }
}