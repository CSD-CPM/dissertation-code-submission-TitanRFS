import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { ServiceRegistryService } from '../services/service-registry.service';
import { ProxyService } from '../services/proxy.service';
import { HealthCheck, ServiceInfo } from '../schemas/common.schemas';

@ApiTags('health')
@Controller()
export class HealthController {
  private readonly startTime = Date.now();

  constructor(
    private readonly serviceRegistry: ServiceRegistryService,
    private readonly proxyService: ProxyService,
  ) {}

  @Get('health/live')
  @ApiOperation({ summary: 'Liveness probe' })
  @ApiResponse({ status: 200, description: 'Service is alive' })
  getLiveness(): HealthCheck {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: Date.now() - this.startTime,
      version: process.env.SERVICE_VERSION || '1.0.0',
    };
  }

  @Get('health/ready')
  @ApiOperation({ summary: 'Readiness probe' })
  @ApiResponse({ status: 200, description: 'Service is ready' })
  async getReadiness(): Promise<HealthCheck & { services?: Record<string, boolean> }> {
    const services: Record<string, boolean> = {};
    
    // Check downstream services
    const registeredServices = this.serviceRegistry.getAllServices();
    
    for (const service of registeredServices) {
      try {
        services[service.service] = await this.proxyService.checkServiceAvailability(service.service);
      } catch (error) {
        services[service.service] = false;
      }
    }

    const allServicesHealthy = Object.values(services).every(healthy => healthy);

    return {
      status: allServicesHealthy ? 'ok' : 'error',
      timestamp: new Date().toISOString(),
      uptime: Date.now() - this.startTime,
      version: process.env.SERVICE_VERSION || '1.0.0',
      services,
    };
  }

  @Get('info')
  @ApiOperation({ summary: 'Service information' })
  @ApiResponse({ status: 200, description: 'Service information' })
  getInfo(): ServiceInfo & { services?: string[] } {
    const registeredServices = this.serviceRegistry.getAllServices();
    
    return {
      name: 'api-gateway',
      version: process.env.SERVICE_VERSION || '1.0.0',
      buildTime: process.env.BUILD_TIME || new Date().toISOString(),
      gitSha: process.env.GIT_SHA || 'unknown',
      environment: process.env.NODE_ENV || 'development',
      services: registeredServices.map(s => s.service),
    };
  }
}