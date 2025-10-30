import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';

// Services
import { HttpClientService } from './services/http-client.service';
import { AuthService } from './services/auth.service';
import { ServiceRegistryService } from './services/service-registry.service';
import { ProxyService } from './services/proxy.service';
import { RateLimitService } from './services/rate-limit.service';
import { ErrorHandlerService } from './services/error-handler.service';

// Controllers
import { ProxyController } from './controllers/proxy.controller';
import { HealthController } from './controllers/health.controller';

// Middleware
import { AuthMiddleware } from './middleware/auth.middleware';

// Configuration
import { loadAppConfig } from './config/app.config';

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      load: [loadAppConfig],
    }),

    // Rate limiting (backup to Redis-based rate limiting)
    ThrottlerModule.forRoot([
      {
        ttl: parseInt(process.env.THROTTLE_TTL || '60000'), // 1 minute
        limit: parseInt(process.env.THROTTLE_LIMIT || '100'), // 100 requests per minute
      },
    ]),
  ],
  controllers: [
    ProxyController,
    HealthController,
  ],
  providers: [
    HttpClientService,
    AuthService,
    ServiceRegistryService,
    ProxyService,
    RateLimitService,
    ErrorHandlerService,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // Apply authentication middleware to all routes except health and public auth endpoints
    consumer
      .apply(AuthMiddleware)
      .exclude(
        'health/(.*)',
        'info',
        'docs/(.*)',
        'docs',
        'v1/auth/login',
        'v1/auth/register',
      )
      .forRoutes('*');
  }
}