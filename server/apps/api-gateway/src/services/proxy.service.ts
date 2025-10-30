import { Injectable, BadGatewayException, ServiceUnavailableException } from '@nestjs/common';
import { HttpClientService, ServiceRequest } from './http-client.service';
import { ServiceRegistryService } from './service-registry.service';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { logger } from '../utils/logger';

export interface ProxyResponse {
  data: any;
  status: number;
  headers: Record<string, string>;
}

@Injectable()
export class ProxyService {
  private readonly logger = logger.child({ service: 'ProxyService' });

  constructor(
    private readonly httpClient: HttpClientService,
    private readonly serviceRegistry: ServiceRegistryService,
  ) {}

  /**
   * Proxy request to appropriate downstream service
   */
  async proxyRequest(
    req: AuthenticatedRequest,
    method: string,
    path: string,
    body?: any,
  ): Promise<ProxyResponse> {
    const traceId = req.traceId;
    
    this.logger.info('Proxying request', {
      method,
      path,
      traceId,
      userId: req.user?.id,
      tenantId: req.user?.tenantId,
    });

    // Determine which service should handle this request
    const serviceRoute = this.serviceRegistry.getServiceForPath(path);
    
    if (!serviceRoute) {
      this.logger.warn('No service found for path', { path, traceId });
      throw new BadGatewayException('Service not found for this path');
    }

    const { service, remainingPath } = serviceRoute;

    // Build the full URL for the downstream service
    const serviceUrl = `${service.baseUrl}${service.pathPrefix}${remainingPath}`;

    // Prepare headers for downstream service
    const headers = this.prepareHeaders(req);

    this.logger.debug('Headers prepared for downstream service', {
      service: service.service,
      url: serviceUrl,
      headers: {
        'x-user-id': headers['x-user-id'],
        'x-tenant-id': headers['x-tenant-id'],
        'x-roles': headers['x-roles'],
        'x-scopes': headers['x-scopes'],
        'x-request-id': headers['x-request-id']
      },
      traceId
    });

    // Prepare query parameters
    const query = req.query as Record<string, any>;

    try {
      this.logger.debug('Making downstream request', {
        service: service.service,
        url: serviceUrl,
        method,
        traceId,
      });

      const serviceRequest: ServiceRequest = {
        method: method as any,
        url: serviceUrl,
        headers,
        query,
        body,
        timeout: service.timeout,
      };

      const response = await this.httpClient.request(serviceRequest);

      this.logger.info('Downstream request completed', {
        service: service.service,
        status: response.status,
        traceId,
      });

      return {
        data: response.data,
        status: response.status,
        headers: this.filterResponseHeaders(response.headers),
      };
    } catch (error) {
      this.logger.error('Downstream request failed', error, {
        service: service.service,
        url: serviceUrl,
        method,
        traceId,
      });

      // Handle different types of errors
      if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
        throw new ServiceUnavailableException(`Service ${service.service} is unavailable`);
      }

      if (error.response) {
        // Service responded with an error - re-throw it so it goes through proper error handling
        this.logger.debug('Re-throwing downstream service error', {
          status: error.response.status,
          service: service.service,
          traceId,
        });
        throw error; // Re-throw the axios error
      }

      // Unknown error
      throw new BadGatewayException('Downstream service error');
    }
  }

  /**
   * Prepare headers for downstream service
   */
  private prepareHeaders(req: AuthenticatedRequest): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };

    // Forward authentication headers
    if (req.headers.authorization) {
      headers['Authorization'] = req.headers.authorization as string;
    }

    // Forward user context headers
    if (req.headers['x-user-id']) {
      headers['x-user-id'] = req.headers['x-user-id'] as string;
    }

    if (req.headers['x-tenant-id']) {
      headers['x-tenant-id'] = req.headers['x-tenant-id'] as string;
    }

    if (req.headers['x-roles']) {
      headers['x-roles'] = req.headers['x-roles'] as string;
    }

    if (req.headers['x-scopes']) {
      headers['x-scopes'] = req.headers['x-scopes'] as string;
    }

    // Forward trace ID
    if (req.traceId) {
      headers['x-request-id'] = req.traceId;
    }

    // Forward other relevant headers
    const headersToForward = [
      'user-agent',
      'accept-language',
      'accept-encoding',
      'x-forwarded-for',
      'x-real-ip',
    ];

    for (const headerName of headersToForward) {
      const headerValue = req.headers[headerName];
      if (headerValue) {
        headers[headerName] = Array.isArray(headerValue) ? headerValue[0] : headerValue;
      }
    }

    return headers;
  }

  /**
   * Filter response headers to only include safe headers
   */
  private filterResponseHeaders(headers: Record<string, string>): Record<string, string> {
    const safeHeaders: Record<string, string> = {};

    // Headers to forward back to client
    const headersToForward = [
      'content-type',
      'content-length',
      'cache-control',
      'expires',
      'last-modified',
      'etag',
      'x-trace-id',
      'x-request-id',
    ];

    for (const headerName of headersToForward) {
      const headerValue = headers[headerName.toLowerCase()];
      if (headerValue) {
        safeHeaders[headerName] = headerValue;
      }
    }

    return safeHeaders;
  }

  /**
   * Check if a service is available
   */
  async checkServiceAvailability(serviceName: string): Promise<boolean> {
    try {
      const service = this.serviceRegistry.getService(serviceName);
      if (!service) {
        return false;
      }

      const healthUrl = `${service.baseUrl}${service.pathPrefix}/health/live`;
      const response = await this.httpClient.get(healthUrl, { timeout: 5000 });
      
      return response.status === 200;
    } catch (error) {
      this.logger.warn('Service health check failed', {
        service: serviceName,
        error: error.message,
      });
      return false;
    }
  }
}