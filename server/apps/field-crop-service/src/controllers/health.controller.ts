import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { appConfig } from '../config/app.config';
import { HealthCheck, ServiceInfo } from '../schemas/common.schemas';

@ApiTags('Health')
@Controller('health')
export class HealthController {
    private readonly startTime = Date.now();

    @Get()
    @ApiOperation({ summary: 'Health check endpoint' })
    @ApiResponse({ status: 200, description: 'Service is healthy' })
    getHealth(): HealthCheck {
        return {
            status: 'ok',
            timestamp: new Date().toISOString(),
            uptime: Math.floor((Date.now() - this.startTime) / 1000),
            version: appConfig.version,
        };
    }

    @Get('info')
    @ApiOperation({ summary: 'Service information' })
    @ApiResponse({ status: 200, description: 'Service information retrieved' })
    getInfo(): ServiceInfo {
        return {
            name: appConfig.serviceName,
            version: appConfig.version,
            buildTime: appConfig.buildTime,
            gitSha: appConfig.gitSha,
            environment: appConfig.environment,
        };
    }
}