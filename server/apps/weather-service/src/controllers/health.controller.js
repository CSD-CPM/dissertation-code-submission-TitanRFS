"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.HealthController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
let HealthController = class HealthController {
    connection;
    constructor(connection) {
        this.connection = connection;
    }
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
    async livenessProbe() {
        return {
            status: 'alive',
            timestamp: new Date().toISOString(),
        };
    }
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
};
exports.HealthController = HealthController;
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({ summary: 'Health check endpoint' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Service is healthy' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], HealthController.prototype, "healthCheck", null);
__decorate([
    (0, common_1.Get)('liveness'),
    (0, swagger_1.ApiOperation)({ summary: 'Kubernetes liveness probe' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Service is alive' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], HealthController.prototype, "livenessProbe", null);
__decorate([
    (0, common_1.Get)('readiness'),
    (0, swagger_1.ApiOperation)({ summary: 'Kubernetes readiness probe' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Service is ready' }),
    (0, swagger_1.ApiResponse)({ status: 503, description: 'Service is not ready' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], HealthController.prototype, "readinessProbe", null);
__decorate([
    (0, common_1.Get)('info'),
    (0, swagger_1.ApiOperation)({ summary: 'Service information' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Service information' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], HealthController.prototype, "serviceInfo", null);
exports.HealthController = HealthController = __decorate([
    (0, swagger_1.ApiTags)('health'),
    (0, common_1.Controller)('health'),
    __param(0, (0, mongoose_1.InjectConnection)()),
    __metadata("design:paramtypes", [mongoose_2.Connection])
], HealthController);
//# sourceMappingURL=health.controller.js.map