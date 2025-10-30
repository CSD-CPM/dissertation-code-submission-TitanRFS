import { Injectable, Logger, Inject } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { LocationLink } from '../entities/location-link.entity';
import { LocationLinkService } from './location-link.service';
import { firstValueFrom } from 'rxjs';

interface FieldData {
  id: string;
  name: string;
  tenantId: string;
  geom?: any;
  areaHa?: number;
  soilType?: string;
  metadata?: Record<string, any>;
}

interface CentroidResponse {
  centroid: {
    lat: number;
    lon: number;
  };
}

@Injectable()
export class LocationLinkAutoGeneratorService {
  private readonly logger = new Logger(LocationLinkAutoGeneratorService.name);
  private readonly fieldCropServiceUrl: string;

  constructor(
    private readonly configService: ConfigService,
    @InjectModel(LocationLink.name) private locationLinkModel: Model<LocationLink>,
    private readonly locationLinkService: LocationLinkService,
    private readonly httpService: HttpService,
  ) {
    this.fieldCropServiceUrl = this.configService.get<string>('weather.serviceUrls.fieldCropService');
  }

  /**
   * Get fields from field-crop-service
   */
  private async getFields(tenantId: string): Promise<FieldData[]> {
    try {
      const response = await firstValueFrom(
        this.httpService.get(`${this.fieldCropServiceUrl}/v1/fields`, {
          headers: {
            'x-tenant-id': tenantId,
            'x-user-id': 'weather-service',
            'x-roles': 'system',
            'x-scopes': 'weather:read',
          },
        })
      );
      return response.data.fields || [];
    } catch (error) {
      this.logger.error('Failed to fetch fields from field-crop-service', error);
      throw new Error('Could not fetch fields data');
    }
  }

  /**
   * Get field centroid from field-crop-service
   */
  private async getFieldCentroid(fieldId: string, tenantId: string): Promise<CentroidResponse | null> {
    try {
      const response = await firstValueFrom(
        this.httpService.get(`${this.fieldCropServiceUrl}/v1/fields/${fieldId}/centroid`, {
          headers: {
            'x-tenant-id': tenantId,
            'x-user-id': 'weather-service',
            'x-roles': 'system',
            'x-scopes': 'weather:read',
          },
        })
      );
      return response.data;
    } catch (error) {
      this.logger.warn(`Failed to get centroid for field ${fieldId}`, error);
      return null;
    }
  }

  /**
   * Check if a field already has a location link
   */
  private async hasLocationLink(fieldId: string, tenantId: string): Promise<boolean> {
    const existingLink = await this.locationLinkModel.findOne({
      fieldId,
      tenantId,
    }).exec();
    return !!existingLink;
  }

  /**
   * Auto-generate location links for fields that have GPS coordinates but no weather location links
   */
  async autoGenerateLocationLinks(tenantId: string): Promise<{
    success: boolean;
    created: number;
    skipped: number;
    errors: string[];
    results: Array<{
      fieldId: string;
      fieldName: string;
      status: 'created' | 'skipped' | 'error';
      reason?: string;
      locationLink?: any;
    }>;
  }> {
    const results = {
      success: true,
      created: 0,
      skipped: 0,
      errors: [],
      results: [],
    };

    try {
      // Get all fields for the tenant
      const fields = await this.getFields(tenantId);
      this.logger.log(`Found ${fields.length} fields for tenant ${tenantId}`);

      for (const field of fields) {
        try {
          // Check if field already has a location link
          const hasLink = await this.hasLocationLink(field.id, tenantId);
          if (hasLink) {
            results.skipped++;
            results.results.push({
              fieldId: field.id,
              fieldName: field.name,
              status: 'skipped',
              reason: 'Location link already exists',
            });
            continue;
          }

          // Get field centroid (GPS coordinates)
          const centroidData = await this.getFieldCentroid(field.id, tenantId);
          if (!centroidData || !centroidData.centroid) {
            results.skipped++;
            results.results.push({
              fieldId: field.id,
              fieldName: field.name,
              status: 'skipped',
              reason: 'No GPS coordinates available',
            });
            continue;
          }

          const allowedChannels = ['email', 'sms', 'push', 'in_app'];
          const requestedChannels = Array.isArray(field?.metadata?.notificationChannels)
            ? field.metadata!.notificationChannels.filter((channel: string) =>
                allowedChannels.includes(channel),
              )
            : [];

          // Create location link using the centroid coordinates
          const locationLinkData = {
            fieldId: field.id,
            fieldName: field.name,
            tenantId: tenantId,
            latitude: centroidData.centroid.lat,
            longitude: centroidData.centroid.lon,
            isActive: true,
            notificationChannels: requestedChannels.length > 0 ? requestedChannels : undefined,
            metadata: {
              autoGenerated: true,
              generatedAt: new Date().toISOString(),
              fieldAreaHa: field.areaHa,
              soilType: field.soilType,
            },
          };

          const locationLink = await this.locationLinkService.create(locationLinkData);
          
          results.created++;
          results.results.push({
            fieldId: field.id,
            fieldName: field.name,
            status: 'created',
            locationLink: {
              id: locationLink.id,
              latitude: locationLink.latitude,
              longitude: locationLink.longitude,
            },
          });

          this.logger.log(`Created location link for field ${field.name} (${field.id})`);

        } catch (error) {
          results.errors.push(`Field ${field.name}: ${error.message}`);
          results.results.push({
            fieldId: field.id,
            fieldName: field.name,
            status: 'error',
            reason: error.message,
          });
          this.logger.error(`Failed to create location link for field ${field.id}`, error);
        }
      }

    } catch (error) {
      results.success = false;
      results.errors.push(`Failed to auto-generate location links: ${error.message}`);
      this.logger.error('Failed to auto-generate location links', error);
    }

    this.logger.log(`Auto-generation completed: ${results.created} created, ${results.skipped} skipped, ${results.errors.length} errors`);
    return results;
  }

  /**
   * Get fields that are missing location links
   */
  async getFieldsMissingLocationLinks(tenantId: string): Promise<{
    fields: Array<{
      id: string;
      name: string;
      hasGpsCoordinates: boolean;
      hasLocationLink: boolean;
    }>;
    summary: {
      total: number;
      withGps: number;
      withLocationLinks: number;
      missingLocationLinks: number;
    };
  }> {
    try {
      const fields = await this.getFields(tenantId);
      const fieldsWithStatus = [];
      let withGps = 0;
      let withLocationLinks = 0;

      for (const field of fields) {
        // Check if field has GPS coordinates by trying to get centroid
        const centroidData = await this.getFieldCentroid(field.id, tenantId);
        const hasGpsCoordinates = !!centroidData?.centroid;
        
        // Check if field has location link
        const hasLocationLink = await this.hasLocationLink(field.id, tenantId);

        if (hasGpsCoordinates) withGps++;
        if (hasLocationLink) withLocationLinks++;

        fieldsWithStatus.push({
          id: field.id,
          name: field.name,
          hasGpsCoordinates,
          hasLocationLink,
        });
      }

      const missingLocationLinks = fieldsWithStatus.filter(
        f => f.hasGpsCoordinates && !f.hasLocationLink
      ).length;

      return {
        fields: fieldsWithStatus,
        summary: {
          total: fields.length,
          withGps,
          withLocationLinks,
          missingLocationLinks,
        },
      };
    } catch (error) {
      this.logger.error('Failed to get fields missing location links', error);
      throw error;
    }
  }
}
