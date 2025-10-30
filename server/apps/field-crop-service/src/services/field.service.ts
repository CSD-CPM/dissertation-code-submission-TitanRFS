import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { Field } from '../entities/field.entity';
import { GeospatialHelper } from '../utils/geospatial';
import { WeatherIntegrationService } from './weather-integration.service';
import { logger } from '../utils/logger';
import {
  CreateFieldRequest,
  UpdateFieldRequest,
  FieldQuery,
  Field as FieldResponse,
} from '../schemas/field-crop.schemas';
import {
  PaginationQuery,
  BoundingBox,
  Coordinate,
  AreaResponse,
  CentroidResponse,
  PaginatedResponse,
  Polygon,
} from '../schemas/common.schemas';

@Injectable()
export class FieldService {
  private readonly logger = logger.child({ service: 'FieldService' });

  constructor(
    @InjectRepository(Field)
    private readonly fieldRepository: Repository<Field>,
    private readonly weatherIntegrationService: WeatherIntegrationService,
  ) { }

  /**
   * Create a new field with geospatial validation
   */
  async createField(
    createFieldDto: CreateFieldRequest,
    tenantId: string,
  ): Promise<FieldResponse> {
    this.logger.info('Creating new field', {
      name: createFieldDto.name,
      tenantId,
    });

    // Validate polygon geometry
    if (!GeospatialHelper.validatePolygon(createFieldDto.geometry)) {
      throw new BadRequestException('Invalid polygon geometry');
    }

    // Check for duplicate field names within tenant
    const existingField = await this.fieldRepository.findOne({
      where: { name: createFieldDto.name, tenantId },
    });

    if (existingField) {
      throw new ConflictException('Field with this name already exists');
    }

    // Calculate area
    const areaHa = GeospatialHelper.calculateAreaHa(createFieldDto.geometry);

    // Validate area (must be reasonable for agricultural fields)
    if (areaHa < 0.01) {
      throw new BadRequestException('Field area is too small (minimum 0.01 hectares)');
    }

    if (areaHa > 10000) {
      throw new BadRequestException('Field area is too large (maximum 10,000 hectares)');
    }

    // Use raw SQL query to insert the field directly to avoid TypeORM's geometry handling issues
    const geoJSONString = JSON.stringify(createFieldDto.geometry);
    
    const result = await this.fieldRepository.manager.query(
      `INSERT INTO fields ("tenantId", name, geom, "areaHa", "soilType", metadata) 
       VALUES ($1, $2, ST_SetSRID(ST_GeomFromGeoJSON($3), 4326)::geometry, $4, $5, $6)
       RETURNING id, "createdAt", "updatedAt"`,
      [
        tenantId,
        createFieldDto.name,
        geoJSONString, // Pass GeoJSON string directly without TypeORM interference
        areaHa,
        createFieldDto.soilType || null,
        createFieldDto.metadata ? JSON.stringify(createFieldDto.metadata) : null,
      ]
    );

    const savedFieldId = result[0].id;

    // Fetch the complete field with proper TypeORM relations and transformations
    const savedField = await this.fieldRepository.findOne({
      where: { id: savedFieldId },
    });

    if (!savedField) {
      throw new Error('Failed to retrieve saved field');
    }

    this.logger.info('Field created successfully', {
      fieldId: savedField.id,
      name: savedField.name,
      areaHa: savedField.areaHa,
      tenantId,
    });

    // Automatically create weather location link for the new field
    try {
      const weatherIntegrated = await this.weatherIntegrationService.integrateWeatherForNewField(
        savedField.id,
        savedField.name,
        tenantId,
        createFieldDto.geometry,
        {
          areaHa: savedField.areaHa,
          soilType: savedField.soilType,
          createdVia: 'field-creation'
        }
      );

      if (weatherIntegrated) {
        this.logger.info('Weather location link created automatically for field', {
          fieldId: savedField.id,
          fieldName: savedField.name
        });
      } else {
        this.logger.warn('Failed to create automatic weather location link for field', {
          fieldId: savedField.id,
          fieldName: savedField.name
        });
      }
    } catch (error) {
      // Don't fail field creation if weather integration fails
      this.logger.error('Weather integration failed for new field', {
        fieldId: savedField.id,
        error: error.message
      });
    }

    return this.convertToResponse(savedField);
  }

  /**
   * Find field by ID with geospatial data conversion
   */
  async findById(id: string, tenantId: string): Promise<FieldResponse | null> {
    const field = await this.fieldRepository.findOne({
      where: { id, tenantId },
      relations: ['cropSchedules'],
    });

    if (!field) {
      return null;
    }

    return this.convertToResponse(field);
  }

  /**
   * Get paginated list of fields with spatial filtering
   */
  async findFields(
    pagination: PaginationQuery,
    tenantId: string,
    filters?: FieldQuery,
  ): Promise<PaginatedResponse<FieldResponse>> {
    const { limit, offset } = pagination;

    let queryBuilder = this.fieldRepository
      .createQueryBuilder('field')
      .where('field.tenantId = :tenantId', { tenantId });

    // Apply filters
    queryBuilder = this.applyFieldFilters(queryBuilder, filters);

    // Get total count
    const total = await queryBuilder.getCount();

    // Get paginated results
    const fields = await queryBuilder
      .orderBy('field.createdAt', 'DESC')
      .skip(offset)
      .take(limit)
      .getMany();

    // Convert PostGIS geometry to GeoJSON for all fields
    const convertedFields = fields.map(field => this.convertToResponse(field));

    return {
      data: convertedFields,
      total,
      limit,
      offset,
      hasMore: offset + limit < total,
    };
  }

  /**
   * Update field with geospatial validation
   */
  async updateField(
    id: string,
    updateFieldDto: UpdateFieldRequest,
    tenantId: string,
  ): Promise<FieldResponse> {
    const field = await this.fieldRepository.findOne({
      where: { id, tenantId },
    });

    if (!field) {
      throw new NotFoundException('Field not found');
    }

    // If geometry is being updated, validate it
    if (updateFieldDto.geom) {
      if (!GeospatialHelper.validatePolygon(updateFieldDto.geom)) {
        throw new BadRequestException('Invalid polygon geometry');
      }

      // Recalculate area
      const areaHa = GeospatialHelper.calculateAreaHa(updateFieldDto.geom);

      if (areaHa < 0.01 || areaHa > 10000) {
        throw new BadRequestException('Field area must be between 0.01 and 10,000 hectares');
      }

      // Convert to PostGIS format
      const postGISGeometry = GeospatialHelper.polygonToPostGIS(updateFieldDto.geom);

      Object.assign(field, {
        ...updateFieldDto,
        areaHa,
        geom: postGISGeometry,
      });
    } else {
      // Update other fields without changing geometry
      Object.assign(field, updateFieldDto);
    }

    const updatedField = await this.fieldRepository.save(field);

    this.logger.info('Field updated successfully', {
      fieldId: field.id,
      tenantId,
    });

    return this.convertToResponse(updatedField);
  }

  /**
   * Delete field (soft delete by checking for active crop schedules)
   */
  async deleteField(id: string, tenantId: string): Promise<void> {
    const field = await this.fieldRepository.findOne({
      where: { id, tenantId },
      relations: ['cropSchedules'],
    });

    if (!field) {
      throw new NotFoundException('Field not found');
    }

    // Check for active crop schedules
    const activeCropSchedules = field.cropSchedules?.filter(
      schedule => schedule.status === 'PLANTED' || schedule.status === 'GROWING'
    );

    if (activeCropSchedules && activeCropSchedules.length > 0) {
      throw new BadRequestException(
        'Cannot delete field with active crop schedules. Please complete or cancel active schedules first.'
      );
    }

    await this.fieldRepository.remove(field);

    this.logger.info('Field deleted successfully', {
      fieldId: field.id,
      tenantId,
    });
  }

  /**
   * Calculate field area using PostGIS
   */
  async calculateFieldArea(id: string, tenantId: string): Promise<AreaResponse> {
    const result = await this.fieldRepository
      .createQueryBuilder('field')
      .select('ST_Area(ST_Transform(field.geom, 3857)) / 10000', 'areaHa')
      .where('field.id = :id AND field.tenantId = :tenantId', { id, tenantId })
      .getRawOne();

    if (!result) {
      throw new NotFoundException('Field not found');
    }

    const areaHa = parseFloat(result.areaHa);

    this.logger.debug('Field area calculated', {
      fieldId: id,
      areaHa,
      tenantId,
    });

    return {
      areaHa: Math.round(areaHa * 100) / 100, // Round to 2 decimal places
    };
  }

  /**
   * Calculate field centroid using PostGIS
   */
  async calculateFieldCentroid(id: string, tenantId: string): Promise<CentroidResponse> {
    const result = await this.fieldRepository
      .createQueryBuilder('field')
      .select([
        'ST_Y(ST_Centroid(field.geom)) as lat',
        'ST_X(ST_Centroid(field.geom)) as lon',
      ])
      .where('field.id = :id AND field.tenantId = :tenantId', { id, tenantId })
      .getRawOne();

    if (!result) {
      throw new NotFoundException('Field not found');
    }

    const lat = parseFloat(result.lat);
    const lon = parseFloat(result.lon);

    this.logger.debug('Field centroid calculated', {
      fieldId: id,
      lat,
      lon,
      tenantId,
    });

    return {
      centroid: {
        lat: Math.round(lat * 1000000) / 1000000, // Round to 6 decimal places
        lon: Math.round(lon * 1000000) / 1000000,
      },
    };
  }

  /**
   * Find fields within a bounding box using spatial query
   */
  async findFieldsInBoundingBox(
    bbox: BoundingBox,
    tenantId: string,
  ): Promise<FieldResponse[]> {
    const fields = await this.fieldRepository
      .createQueryBuilder('field')
      .where('field.tenantId = :tenantId', { tenantId })
      .andWhere(
        'ST_Intersects(field.geom, ST_MakeEnvelope(:minLon, :minLat, :maxLon, :maxLat, 4326))',
        {
          minLon: bbox.minLon,
          minLat: bbox.minLat,
          maxLon: bbox.maxLon,
          maxLat: bbox.maxLat,
        }
      )
      .getMany();

    this.logger.debug('Fields found in bounding box', {
      bbox,
      count: fields.length,
      tenantId,
    });

    return fields.map(field => this.convertToResponse(field));
  }

  /**
   * Check if a point is within any field
   */
  async findFieldContainingPoint(
    coordinate: Coordinate,
    tenantId: string,
  ): Promise<FieldResponse | null> {
    const field = await this.fieldRepository
      .createQueryBuilder('field')
      .where('field.tenantId = :tenantId', { tenantId })
      .andWhere(
        'ST_Contains(field.geom, ST_SetSRID(ST_MakePoint(:lon, :lat), 4326))',
        {
          lon: coordinate.lon,
          lat: coordinate.lat,
        }
      )
      .getOne();

    if (!field) {
      return null;
    }

    this.logger.debug('Field containing point found', {
      fieldId: field.id,
      coordinate,
      tenantId,
    });

    return this.convertToResponse(field);
  }

  /**
   * Apply field filters to query builder
   */
  private applyFieldFilters(
    queryBuilder: SelectQueryBuilder<Field>,
    filters?: FieldQuery,
  ): SelectQueryBuilder<Field> {
    if (!filters) {
      return queryBuilder;
    }

    // Name filter (case-insensitive partial match)
    if (filters.name) {
      queryBuilder.andWhere('LOWER(field.name) LIKE LOWER(:name)', {
        name: `%${filters.name}%`,
      });
    }

    // Soil type filter
    if (filters.soilType) {
      queryBuilder.andWhere('field.soilType = :soilType', {
        soilType: filters.soilType,
      });
    }

    // Bounding box filter
    if (filters.bbox) {
      const bboxParts = filters.bbox.split(',').map(Number);
      if (bboxParts.length === 4) {
        const [minLon, minLat, maxLon, maxLat] = bboxParts;
        queryBuilder.andWhere(
          'ST_Intersects(field.geom, ST_MakeEnvelope(:minLon, :minLat, :maxLon, :maxLat, 4326))',
          { minLon, minLat, maxLon, maxLat }
        );
      }
    }

    return queryBuilder;
  }

  /**
   * Convert Field entity to response format with GeoJSON
   */
  private convertToResponse(field: Field): FieldResponse {
    // Parse stored GeoJSON string back to object
    let polygon;
    try {
      // The geom field now contains GeoJSON string, not WKT
      polygon = typeof field.geom === 'string' ? JSON.parse(field.geom) : field.geom;
    } catch (error) {
      this.logger.warn('Failed to parse stored GeoJSON geometry', {
        fieldId: field.id,
        error: error.message,
      });
      
      // Fallback: return with empty polygon if parsing fails
      polygon = {
        type: 'Polygon',
        coordinates: []
      };
    }

    return {
      id: field.id,
      tenantId: field.tenantId,
      name: field.name,
      geom: polygon,
      areaHa: field.areaHa,
      soilType: field.soilType,
      metadata: field.metadata,
      createdAt: field.createdAt,
      updatedAt: field.updatedAt,
    };
  }

  /**
   * Bulk associate all fields with weather tracking
   */
  async bulkAssociateWithWeather(tenantId: string): Promise<any> {
    try {
      // Get all fields for the tenant
      const fields = await this.fieldRepository.find({
        where: { tenantId },
      });

      if (fields.length === 0) {
        return {
          success: true,
          message: 'No fields found to associate',
          associatedCount: 0,
        };
      }

      // Calculate centroids for each field
      const associations = [];
      for (const field of fields) {
        try {
          const centroidResult = await this.fieldRepository
            .createQueryBuilder('field')
            .select([
              'ST_Y(ST_Centroid(field.geom)) as lat',
              'ST_X(ST_Centroid(field.geom)) as lon',
            ])
            .where('field.id = :id', { id: field.id })
            .getRawOne();

          if (centroidResult && centroidResult.lat && centroidResult.lon) {
            associations.push({
              fieldId: field.id,
              fieldName: field.name,
              latitude: parseFloat(centroidResult.lat),
              longitude: parseFloat(centroidResult.lon),
              autoFetchWeather: true,
            });
          }
        } catch (error) {
          this.logger.error(`Failed to calculate centroid for field ${field.id}:`, error);
        }
      }

      if (associations.length === 0) {
        return {
          success: false,
          message: 'Failed to calculate centroids for any fields',
          associatedCount: 0,
        };
      }

      // Call weather service bulk association endpoint
      const weatherServiceUrl = process.env.WEATHER_SERVICE_URL || 'http://weather-service:3007';
      const axios = require('axios');
      
      const response = await axios.post(
        `${weatherServiceUrl}/v1/field-weather/associate/bulk`,
        {
          tenantId,
          associations,
        },
        {
          headers: {
            'Content-Type': 'application/json',
          },
          timeout: 30000,
        }
      );

      this.logger.info(`Successfully associated ${associations.length} fields with weather tracking`, {
        tenantId,
        fieldCount: associations.length,
      });

      return {
        success: true,
        message: `Successfully associated ${associations.length} fields with weather tracking`,
        associatedCount: associations.length,
        details: response.data,
      };
    } catch (error) {
      this.logger.error('Failed to bulk associate fields with weather:', error);
      throw new BadRequestException(
        `Failed to associate fields with weather: ${error.message}`
      );
    }
  }
}