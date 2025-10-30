import { Injectable } from '@nestjs/common';
import { ServiceRoute } from '../schemas/common.schemas';
import { logger } from '../utils/logger';

@Injectable()
export class ServiceRegistryService {
  private readonly logger = logger.child({ service: 'ServiceRegistryService' });
  private readonly services: Map<string, ServiceRoute> = new Map();

  constructor() {
    this.initializeServices();
  }

  /**
   * Initialize service registry with configured services
   */
  private initializeServices() {
    const serviceConfigs: ServiceRoute[] = [
      {
        service: 'auth-user-service',
        baseUrl: process.env.AUTH_SERVICE_URL || 'http://auth-user-service:3001',
        pathPrefix: '/v1',
        timeout: 10000,
        retries: 3,
      },
      {
        service: 'field-crop-service',
        baseUrl: process.env.FIELD_CROP_SERVICE_URL || 'http://field-crop-service:3002',
        pathPrefix: '/v1',
        timeout: 15000,
        retries: 3,
      },
      {
        service: 'task-staff-service',
        baseUrl: process.env.TASK_STAFF_SERVICE_URL || 'http://task-staff-service:3003',
        pathPrefix: '/v1',
        timeout: 10000,
        retries: 3,
      },
      {
        service: 'equipment-inventory-service',
        baseUrl: process.env.EQUIPMENT_INVENTORY_SERVICE_URL || 'http://equipment-inventory-service:3004',
        pathPrefix: '/v1',
        timeout: 10000,
        retries: 3,
      },
      {
        service: 'financial-service',
        baseUrl: process.env.FINANCIAL_SERVICE_URL || 'http://financial-service:3005',
        pathPrefix: '/v1',
        timeout: 10000,
        retries: 3,
      },
      {
        service: 'notification-service',
        baseUrl: process.env.NOTIFICATION_SERVICE_URL || 'http://notification-service:3006',
        pathPrefix: '',
        timeout: 10000,
        retries: 3,
      },
      {
        service: 'weather-service',
        baseUrl: process.env.WEATHER_SERVICE_URL || 'http://weather-service:3007',
        pathPrefix: '/v1',
        timeout: 15000,
        retries: 3,
      },
    ];

    for (const config of serviceConfigs) {
      this.services.set(config.service, config);
      this.logger.info('Registered service', {
        service: config.service,
        baseUrl: config.baseUrl,
        pathPrefix: config.pathPrefix,
      });
    }
  }

  /**
   * Get service configuration by name
   */
  getService(serviceName: string): ServiceRoute | null {
    return this.services.get(serviceName) || null;
  }

  /**
   * Get all registered services
   */
  getAllServices(): ServiceRoute[] {
    return Array.from(this.services.values());
  }

  /**
   * Resolve service URL for a given path
   */
  resolveServiceUrl(serviceName: string, path: string): string | null {
    const service = this.getService(serviceName);
    if (!service) {
      return null;
    }

    // Remove leading slash from path if present
    const cleanPath = path.startsWith('/') ? path.substring(1) : path;
    
    return `${service.baseUrl}${service.pathPrefix}/${cleanPath}`;
  }

  /**
   * Determine which service should handle a request based on path
   */
  getServiceForPath(path: string): { service: ServiceRoute; remainingPath: string } | null {
    // Validate path parameter
    if (!path || typeof path !== 'string') {
      this.logger.warn('Invalid path provided to getServiceForPath', { path });
      return null;
    }

    // Route mapping based on path prefixes (including /v1 prefix from ProxyController)
    const routeMap: Record<string, string> = {
      '/v1/auth': 'auth-user-service',
      '/v1/users': 'auth-user-service',
      '/v1/roles': 'auth-user-service',
      '/v1/permissions': 'auth-user-service',
      '/v1/audit-logs': 'auth-user-service',
      '/v1/fields': 'field-crop-service',
      '/v1/crops': 'field-crop-service',
      '/v1/varieties': 'field-crop-service',
      '/v1/crop-schedules': 'field-crop-service',
      '/v1/operations': 'field-crop-service',
      '/v1/staff': 'task-staff-service',
      '/v1/tasks': 'task-staff-service',
      '/v1/shifts': 'task-staff-service',
      '/v1/timesheets': 'task-staff-service',
      '/v1/equipment': 'equipment-inventory-service',
      '/v1/maintenance': 'equipment-inventory-service',
      '/v1/inventory': 'equipment-inventory-service',
      '/v1/stock': 'equipment-inventory-service',
      '/v1/stock-movements': 'equipment-inventory-service',
      '/v1/suppliers': 'equipment-inventory-service',
      '/v1/livestock': 'equipment-inventory-service',
      '/v1/accounts': 'financial-service',
      '/v1/transactions': 'financial-service',
      '/v1/reports': 'financial-service',
      '/v1/categories': 'financial-service',
      '/v1/financial/accounts': 'financial-service',
      '/v1/financial/transactions': 'financial-service',
      '/v1/financial/reports': 'financial-service',
      '/v1/financial/categories': 'financial-service',
      '/v1/financial/budgets': 'financial-service',
      '/v1/notifications': 'notification-service',
      '/v1/subscriptions': 'notification-service',
      '/v1/templates': 'notification-service',
      '/v1/device-tokens': 'notification-service',
      '/v1/messaging': 'notification-service',
      '/v1/weather': 'weather-service',
      '/v1/weather-data': 'weather-service',
      '/v1/weather-scheduler': 'weather-service',
      '/v1/field-weather': 'weather-service',
      '/v1/field-notifications': 'weather-service',
      '/v1/alerts': 'weather-service',
      '/v1/location-links': 'weather-service',
    };

    // Find matching route
    for (const [prefix, serviceName] of Object.entries(routeMap)) {
      if (path.startsWith(prefix)) {
        const service = this.getService(serviceName);
        if (service) {
          // Determine remaining path based on service configuration
          let remainingPath: string;
          
          if (prefix.startsWith('/v1/financial/')) {
            // Financial service: strip both /v1 and /financial to get the actual endpoint
            // e.g., /v1/financial/accounts -> /accounts
            remainingPath = path.replace('/v1/financial', '');
          } else if (serviceName === 'notification-service' || serviceName === 'weather-service') {
            // Notification and Weather services: strip /v1 prefix, pathPrefix will add it back as needed
            // notification-service: /v1/notifications -> /notifications (pathPrefix: '')
            // weather-service: /v1/weather/... -> /weather/... (pathPrefix: '/v1' adds it back)
            remainingPath = path.startsWith('/v1') ? path.substring(3) : path;
          } else {
            // Other services: remove the /v1 prefix since it's already in the service pathPrefix
            remainingPath = path.startsWith('/v1') ? path.substring(3) : path;
          }
          
          return {
            service,
            remainingPath: remainingPath.startsWith('/') ? remainingPath : `/${remainingPath}`,
          };
        }
      }
    }

    return null;
  }

  /**
   * Check if a service is healthy
   */
  async checkServiceHealth(serviceName: string): Promise<boolean> {
    const service = this.getService(serviceName);
    if (!service) {
      return false;
    }

    try {
      // This would typically make a health check request
      // For now, we'll just return true
      return true;
    } catch (error) {
      this.logger.error('Service health check failed', error, {
        service: serviceName,
      });
      return false;
    }
  }
}