import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { logger } from './utils/logger';

async function bootstrap() {
  try {
    const app = await NestFactory.create(AppModule, {
      logger: false, // Use custom logger
      abortOnError: false, // Don't crash on startup errors
    });

    // Global validation pipe
    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );

    // CORS configuration
    app.enableCors({
      origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3000'],
      credentials: true,
    });

    // API versioning
    app.setGlobalPrefix('v1');

    // Swagger documentation (only in dev, and make it non-blocking)
    if (process.env.NODE_ENV !== 'production') {
      try {
        const config = new DocumentBuilder()
          .setTitle('Auth & User Service')
          .setDescription('Authentication and User Management API')
          .setVersion('1.0')
          .addBearerAuth()
          .addTag('auth', 'Authentication endpoints')
          .addTag('users', 'User management endpoints')
          .addTag('health', 'Health check endpoints')
          .build();

        const document = SwaggerModule.createDocument(app, config);
        SwaggerModule.setup('v1/docs', app, document);
      } catch (error) {
        logger.warn('Failed to setup Swagger documentation', error);
        // Continue startup even if Swagger fails
      }
    }

    const port = process.env.PORT || 3001;
    
    // Start listening (this should not block)
    await app.listen(port);

    logger.info('Auth & User Service started successfully', {
      port,
      environment: process.env.NODE_ENV,
      version: process.env.SERVICE_VERSION || '1.0.0',
      pid: process.pid,
    });

  } catch (error) {
    logger.error('Failed to start Auth & User Service', error);
    // Give it a moment before exiting to allow logging
    setTimeout(() => process.exit(1), 1000);
  }
}

bootstrap().catch((error) => {
  logger.error('Failed to start Auth & User Service', error);
  process.exit(1);
});