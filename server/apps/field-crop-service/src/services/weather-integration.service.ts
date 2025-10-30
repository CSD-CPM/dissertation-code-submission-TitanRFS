import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { AxiosResponse } from 'axios';

export interface CreateLocationLinkRequest {
  fieldId: string;
  fieldName: string;
  tenantId: string;
  latitude: number;
  longitude: number;
  elevation?: number;
  timezone?: string;
  metadata?: Record<string, any>;
}

@Injectable()
export class WeatherIntegrationService {
  private readonly logger = new Logger(WeatherIntegrationService.name);

  constructor(private readonly httpService: HttpService) {}

  /**
   * Create a weather location link for a newly created field
   */
  async createLocationLinkForField(
    fieldId: string,
    fieldName: string,
    tenantId: string,
    latitude: number,
    longitude: number,
    metadata?: Record<string, any>
  ): Promise<boolean> {
    try {
      const weatherServiceUrl = process.env.WEATHER_SERVICE_URL || 'http://weather-service:3007';
      
      const locationLinkData: CreateLocationLinkRequest = {
        fieldId,
        fieldName,
        tenantId,
        latitude,
        longitude,
        metadata: {
          ...metadata,
          autoCreated: true,
          createdAt: new Date().toISOString(),
          source: 'field-creation'
        }
      };

      this.logger.log(`Creating weather location link for field ${fieldName} (${fieldId})`);

      const response: AxiosResponse = await firstValueFrom(
        this.httpService.post(`${weatherServiceUrl}/location-links`, locationLinkData, {
          headers: {
            'Content-Type': 'application/json',
          },
          timeout: 5000, // 5 second timeout
        })
      );

      if (response.status === 201) {
        this.logger.log(`Successfully created weather location link for field ${fieldId}`);
        return true;
      } else {
        this.logger.warn(`Unexpected response status ${response.status} when creating location link for field ${fieldId}`);
        return false;
      }

    } catch (error) {
      this.logger.error(`Failed to create weather location link for field ${fieldId}:`, {
        error: error.message,
        fieldId,
        fieldName,
        tenantId
      });
      
      // Don't throw error - weather integration failure shouldn't break field creation
      return false;
    }
  }

  /**
   * Calculate field centroid coordinates from polygon geometry
   */
  calculatePolygonCentroid(geometry: any): { latitude: number; longitude: number } | null {
    try {
      if (!geometry || geometry.type !== 'Polygon' || !geometry.coordinates || !geometry.coordinates[0]) {
        return null;
      }

      const coordinates = geometry.coordinates[0]; // First ring of the polygon
      if (coordinates.length < 4) {
        return null;
      }

      // Calculate centroid using simple average of all points (excluding last duplicate point)
      let sumLat = 0;
      let sumLng = 0;
      const pointCount = coordinates.length - 1; // Exclude the duplicate closing point

      for (let i = 0; i < pointCount; i++) {
        const [lng, lat] = coordinates[i];
        sumLng += lng;
        sumLat += lat;
      }

      return {
        latitude: sumLat / pointCount,
        longitude: sumLng / pointCount
      };

    } catch (error) {
      this.logger.error('Failed to calculate polygon centroid:', error);
      return null;
    }
  }

  /**
   * Create weather location link automatically during field creation
   */
  async integrateWeatherForNewField(
    fieldId: string,
    fieldName: string,
    tenantId: string,
    geometry: any,
    metadata?: Record<string, any>
  ): Promise<boolean> {
    const centroid = this.calculatePolygonCentroid(geometry);
    
    if (!centroid) {
      this.logger.warn(`Could not calculate centroid for field ${fieldId}, skipping weather integration`);
      return false;
    }

    return await this.createLocationLinkForField(
      fieldId,
      fieldName,
      tenantId,
      centroid.latitude,
      centroid.longitude,
      metadata
    );
  }
}
