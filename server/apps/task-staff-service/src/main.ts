import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
    const app = await NestFactory.create(AppModule);

    // Global validation pipe
    app.useGlobalPipes(
        new ValidationPipe({
            whitelist: true,
            forbidNonWhitelisted: true,
            transform: true,
        }),
    );

    // CORS configuration
    app.enableCors({
        origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3000'],
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
        allowedHeaders: ['Content-Type', 'Authorization'],
        credentials: true,
    });

    // API versioning
    app.setGlobalPrefix('v1');

    // Swagger documentation
    const config = new DocumentBuilder()
        .setTitle('Task & Staff Service API')
        .setDescription('Task and Staff Management Service for AgriManager platform')
        .setVersion('1.0')
        .addBearerAuth()
        .addTag('Staff', 'Staff management operations')
        .addTag('Tasks', 'Task management operations')
        .addTag('Shifts', 'Shift management operations')
        .addTag('Timesheets', 'Timesheet management operations')
        .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document, {
        swaggerOptions: {
            persistAuthorization: true,
        },
    });

    // Health check endpoint
    app.use('/health', (req, res) => {
        res.status(200).json({
            status: 'ok',
            timestamp: new Date().toISOString(),
            service: 'task-staff-service',
            version: process.env.npm_package_version || '1.0.0',
        });
    });

    const port = process.env.PORT || 3003;
    await app.listen(port);

    console.log(`🚀 Task & Staff Service is running on: http://localhost:${port}`);
    console.log(`📚 API Documentation: http://localhost:${port}/api/docs`);
    console.log(`❤️ Health Check: http://localhost:${port}/health`);
}

bootstrap().catch((error) => {
    console.error('Failed to start Task & Staff Service:', error);
    process.exit(1);
});