import {
    Controller,
    Get,
    Post,
    Body,
    Patch,
    Param,
    Delete,
    Query,
    ParseIntPipe,
    HttpStatus,
    HttpException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiBody, ApiBearerAuth } from '@nestjs/swagger';
import { LocationLinkService } from '../services/location-link.service';
import { LocationLinkAutoGeneratorService } from '../services/location-link-auto-generator.service';
import { CreateLocationLink, UpdateLocationLink, LocationQuery, BulkLocationLink } from '../schemas/location-link.schema';

@ApiTags('location-links')
@ApiBearerAuth()
@Controller('location-links')
export class LocationLinkController {
    constructor(
        private readonly locationLinkService: LocationLinkService,
        private readonly autoGeneratorService: LocationLinkAutoGeneratorService,
    ) { }

    @Post()
    @ApiOperation({ summary: 'Create a new location link' })
    @ApiResponse({ status: 201, description: 'Location link created successfully' })
    @ApiResponse({ status: 409, description: 'Location link already exists for this field' })
    async create(@Body() createLocationLinkDto: CreateLocationLink) {
        try {
            const locationLink = await this.locationLinkService.create(createLocationLinkDto);
            return {
                success: true,
                data: locationLink,
                message: 'Location link created successfully',
            };
        } catch (error) {
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'CREATION_FAILED',
                },
                error.status || HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Post('bulk')
    @ApiOperation({ summary: 'Create multiple location links' })
    @ApiResponse({ status: 201, description: 'Location links created successfully' })
    @ApiResponse({ status: 409, description: 'Some location links already exist' })
    async bulkCreate(@Body() bulkLocationLinkDto: BulkLocationLink) {
        try {
            const locationLinks = await this.locationLinkService.bulkCreate(bulkLocationLinkDto.locations);
            return {
                success: true,
                data: locationLinks,
                message: `${locationLinks.length} location links created successfully`,
            };
        } catch (error) {
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'BULK_CREATION_FAILED',
                },
                error.status || HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Get()
    @ApiOperation({ summary: 'Get all location links for a tenant' })
    @ApiQuery({ name: 'tenantId', required: true, description: 'Tenant ID' })
    @ApiQuery({ name: 'page', required: false, description: 'Page number' })
    @ApiQuery({ name: 'limit', required: false, description: 'Items per page' })
    @ApiQuery({ name: 'isActive', required: false, description: 'Filter by active status' })
    async findAll(
        @Query('tenantId') tenantId: string,
        @Query('page', new ParseIntPipe({ optional: true })) page: number = 1,
        @Query('limit', new ParseIntPipe({ optional: true })) limit: number = 10,
        @Query('isActive') isActive?: string,
    ) {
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
        } catch (error) {
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'RETRIEVAL_FAILED',
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Get('nearby')
    @ApiOperation({ summary: 'Find location links near coordinates' })
    @ApiQuery({ name: 'latitude', required: true, description: 'Latitude' })
    @ApiQuery({ name: 'longitude', required: true, description: 'Longitude' })
    @ApiQuery({ name: 'radius', required: false, description: 'Search radius in km' })
    async findNearby(@Query() query: LocationQuery) {
        try {
            const locationLinks = await this.locationLinkService.findNearby(query);

            return {
                success: true,
                data: locationLinks,
                message: `Found ${locationLinks.length} location links within ${query.radius}km`,
            };
        } catch (error) {
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'SEARCH_FAILED',
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Get('stats/:tenantId')
    @ApiOperation({ summary: 'Get location statistics for a tenant' })
    async getStats(@Param('tenantId') tenantId: string) {
        try {
            const stats = await this.locationLinkService.getLocationStats(tenantId);

            return {
                success: true,
                data: stats,
                message: 'Location statistics retrieved successfully',
            };
        } catch (error) {
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'STATS_FAILED',
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Get('field/:fieldId')
    @ApiOperation({ summary: 'Get location link by field ID' })
    async findByFieldId(@Param('fieldId') fieldId: string) {
        try {
            const locationLink = await this.locationLinkService.findByFieldId(fieldId);

            return {
                success: true,
                data: locationLink,
                message: 'Location link retrieved successfully',
            };
        } catch (error) {
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'NOT_FOUND',
                },
                error.status || HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Get('tenant/:tenantId')
    @ApiOperation({ summary: 'Get all location links for a tenant' })
    async findByTenantId(@Param('tenantId') tenantId: string) {
        try {
            const locationLinks = await this.locationLinkService.findByTenantId(tenantId);

            return {
                success: true,
                data: locationLinks,
                message: `Retrieved ${locationLinks.length} location links`,
            };
        } catch (error) {
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'RETRIEVAL_FAILED',
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Get(':id')
    @ApiOperation({ summary: 'Get location link by ID' })
    async findOne(@Param('id') id: string) {
        try {
            const locationLink = await this.locationLinkService.findOne(id);

            return {
                success: true,
                data: locationLink,
                message: 'Location link retrieved successfully',
            };
        } catch (error) {
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'NOT_FOUND',
                },
                error.status || HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Patch(':id')
    @ApiOperation({ summary: 'Update location link' })
    @ApiResponse({ status: 200, description: 'Location link updated successfully' })
    async update(@Param('id') id: string, @Body() updateLocationLinkDto: UpdateLocationLink) {
        try {
            const locationLink = await this.locationLinkService.update(id, updateLocationLinkDto);

            return {
                success: true,
                data: locationLink,
                message: 'Location link updated successfully',
            };
        } catch (error) {
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'UPDATE_FAILED',
                },
                error.status || HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Delete location link' })
    @ApiResponse({ status: 200, description: 'Location link deleted successfully' })
    async remove(@Param('id') id: string) {
        try {
            await this.locationLinkService.remove(id);

            return {
                success: true,
                message: 'Location link deleted successfully',
            };
        } catch (error) {
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'DELETION_FAILED',
                },
                error.status || HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Patch(':id/weather-update')
    @ApiOperation({ summary: 'Update weather timestamp for location link' })
    async updateWeatherTimestamp(@Param('id') id: string) {
        try {
            await this.locationLinkService.updateWeatherTimestamp(id);

            return {
                success: true,
                message: 'Weather timestamp updated successfully',
            };
        } catch (error) {
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'UPDATE_FAILED',
                },
                error.status || HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Post('auto-generate/:tenantId')
    @ApiOperation({ summary: 'Auto-generate location links for fields with GPS coordinates' })
    @ApiResponse({ status: 201, description: 'Location links auto-generated successfully' })
    async autoGenerateLocationLinks(@Param('tenantId') tenantId: string) {
        try {
            const result = await this.autoGeneratorService.autoGenerateLocationLinks(tenantId);

            return {
                success: result.success,
                data: {
                    created: result.created,
                    skipped: result.skipped,
                    errors: result.errors,
                    results: result.results,
                },
                message: `Auto-generation completed: ${result.created} created, ${result.skipped} skipped${result.errors.length > 0 ? `, ${result.errors.length} errors` : ''}`,
            };
        } catch (error) {
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'AUTO_GENERATION_FAILED',
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    @Get('missing-links/:tenantId')
    @ApiOperation({ summary: 'Get fields that are missing location links' })
    @ApiResponse({ status: 200, description: 'Missing location links analysis retrieved' })
    async getFieldsMissingLocationLinks(@Param('tenantId') tenantId: string) {
        try {
            const result = await this.autoGeneratorService.getFieldsMissingLocationLinks(tenantId);

            return {
                success: true,
                data: result,
                message: `Found ${result.summary.missingLocationLinks} fields with GPS coordinates but no location links`,
            };
        } catch (error) {
            throw new HttpException(
                {
                    success: false,
                    message: error.message,
                    error: 'ANALYSIS_FAILED',
                },
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }
}