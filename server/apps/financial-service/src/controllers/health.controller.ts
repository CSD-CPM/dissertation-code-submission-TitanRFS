import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { HealthCheck, ServiceInfo } from '../schemas/common.schemas';

@ApiTags('health')
@Controller('health')
export class HealthController {
    @Get()
    @ApiOperation({ summary: 'Health check endpoint' })
    @ApiResponse({ status: 200, description: 'Service is healthy' })
    getHealth(): HealthCheck {
        return {
            status: 'ok',
            timestamp: new Date().toISOString(),
            uptime: process.uptime(),
            version: process.env.SERVICE_VERSION || '1.0.0',
        };
    }

    @Get('info')
    @ApiOperation({ summary: 'Service information endpoint' })
    @ApiResponse({ status: 200, description: 'Service information' })
    getInfo(): ServiceInfo {
        return {
            name: 'financial-service',
            version: process.env.SERVICE_VERSION || '1.0.0',
            buildTime: process.env.BUILD_TIME || new Date().toISOString(),
            gitSha: process.env.GIT_SHA || 'unknown',
            environment: process.env.NODE_ENV || 'development',
        };
    }
}