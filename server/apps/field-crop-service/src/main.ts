import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { appConfig } from './config/app.config';
import { logger } from './utils/logger';

async function bootstrap() {
    const app = await NestFactory.create(AppModule, {
        logger: ['error', 'warn', 'log'],
    });

    // Global validation pipe
    app.useGlobalPipes(new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
    }));

    // CORS configuration
    app.enableCors({
        origin: process.env.CORS_ORIGIN || '*',
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
        allowedHeaders: ['Content-Type', 'Authorization', 'x-tenant-id', 'x-user-id'],
    });

    // API versioning
    app.setGlobalPrefix('v1');

    // Swagger documentation
    const config = new DocumentBuilder()
        .setTitle('Field & Crop Service')
        .setDescription('Field and Crop Management Service with PostGIS support')
        .setVersion(appConfig.version)
        .addBearerAuth()
        .addTag('Health', 'Health check endpoints')
        .addTag('Fields', 'Field management with geospatial data')
        .addTag('Crops', 'Crop management')
        .addTag('Varieties', 'Crop variety management')
        .addTag('Crop Schedules', 'Crop scheduling and planning')
        .addTag('Operations', 'Field operation tracking')
        .addTag('Attachments', 'File attachment management')
        .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document);

    await app.listen(appConfig.port);

    logger.info('Field & Crop Service started', {
        port: appConfig.port,
        environment: appConfig.environment,
        version: appConfig.version,
        docsUrl: `http://localhost:${appConfig.port}/api/docs`,
    });
}

bootstrap().catch((error) => {
    logger.error('Failed to start Field & Crop Service', error);
    process.exit(1);
});