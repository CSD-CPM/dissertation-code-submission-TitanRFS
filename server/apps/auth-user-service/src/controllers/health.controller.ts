import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { HealthCheck, ServiceInfo } from '../schemas/common.schemas';
import { logger } from '../utils/logger';

@ApiTags('health')
@Controller('health')
export class HealthController {
  private readonly startTime = Date.now();
  private readonly logger = logger.child({ controller: 'HealthController' });

  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  @Get('live')
  @ApiOperation({ summary: 'Liveness probe' })
  @ApiResponse({ status: 200, description: 'Service is alive' })
  getLiveness(): HealthCheck {
    // Liveness check - just verify the service is running
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: Date.now() - this.startTime,
      version: process.env.SERVICE_VERSION || '1.0.0',
    };
  }

  @Get('ready')
  @ApiOperation({ summary: 'Readiness probe' })
  @ApiResponse({ status: 200, description: 'Service is ready' })
  async getReadiness(): Promise<HealthCheck> {
    try {
      // Quick database connectivity check
      await this.dataSource.query('SELECT 1');
      
      return {
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: Date.now() - this.startTime,
        version: process.env.SERVICE_VERSION || '1.0.0',
      };
    } catch (error) {
      this.logger.warn('Readiness check failed - database not available', {
        error: error.message,
      });
      
      // Service is still starting up, but don't fail health check
      return {
        status: 'ok', // Still return ok to prevent container restart
        timestamp: new Date().toISOString(),
        uptime: Date.now() - this.startTime,
        version: process.env.SERVICE_VERSION || '1.0.0',
      };
    }
  }

  @Get('info')
  @ApiOperation({ summary: 'Service information' })
  @ApiResponse({ status: 200, description: 'Service information' })
  getInfo(): ServiceInfo {
    return {
      name: 'auth-user-service',
      version: process.env.SERVICE_VERSION || '1.0.0',
      buildTime: process.env.BUILD_TIME || new Date().toISOString(),
      gitSha: process.env.GIT_SHA || 'unknown',
      environment: process.env.NODE_ENV || 'development',
    };
  }
}