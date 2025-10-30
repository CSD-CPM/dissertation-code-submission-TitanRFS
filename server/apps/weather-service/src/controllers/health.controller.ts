import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';

@ApiTags('health')
@Controller('health')
export class HealthController {
    constructor(@InjectConnection() private connection: Connection) { }

    @Get()
    @ApiOperation({ summary: 'Health check endpoint' })
    @ApiResponse({ status: 200, description: 'Service is healthy' })
    async healthCheck() {
        const mongoStatus = this.connection.readyState === 1 ? 'connected' : 'disconnected';

        return {
            status: 'ok',
            timestamp: new Date().toISOString(),
            service: 'weather-service',
            version: '1.0.0',
            dependencies: {
                mongodb: {
                    status: mongoStatus,
                    connected: this.connection.readyState === 1,
                },
            },
        };
    }

    @Get('liveness')
    @ApiOperation({ summary: 'Kubernetes liveness probe' })
    @ApiResponse({ status: 200, description: 'Service is alive' })
    async livenessProbe() {
        return {
            status: 'alive',
            timestamp: new Date().toISOString(),
        };
    }

    @Get('readiness')
    @ApiOperation({ summary: 'Kubernetes readiness probe' })
    @ApiResponse({ status: 200, description: 'Service is ready' })
    @ApiResponse({ status: 503, description: 'Service is not ready' })
    async readinessProbe() {
        const isMongoReady = this.connection.readyState === 1;

        if (!isMongoReady) {
            return {
                status: 'not ready',
                timestamp: new Date().toISOString(),
                reason: 'MongoDB not connected',
            };
        }

        return {
            status: 'ready',
            timestamp: new Date().toISOString(),
        };
    }

    @Get('info')
    @ApiOperation({ summary: 'Service information' })
    @ApiResponse({ status: 200, description: 'Service information' })
    async serviceInfo() {
        return {
            service: 'weather-service',
            version: '1.0.0',
            description: 'Weather information and forecasting service for AgriManager',
            environment: process.env.NODE_ENV || 'development',
            timestamp: new Date().toISOString(),
            uptime: process.uptime(),
            memory: process.memoryUsage(),
            features: [
                'Current weather data',
                'Weather forecasts',
                'Weather alerts',
                'Historical weather data',
                'Location-based weather queries',
                'Multi-provider support',
                'Redis caching',
                'MongoDB storage',
            ],
            providers: {
                supported: ['openweathermap', 'weatherapi', 'accuweather', 'mock'],
                current: process.env.WEATHER_PROVIDER || 'mock',
            },
        };
    }
}