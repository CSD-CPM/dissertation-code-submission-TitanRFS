import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
    const app = await NestFactory.create(AppModule);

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

    // Swagger documentation
    const config = new DocumentBuilder()
        .setTitle('Notification Service API')
        .setDescription('Notification and messaging service')
        .setVersion('1.0')
        .addBearerAuth()
        .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document);

    const port = process.env.PORT || 3006;
    await app.listen(port);

    console.log(`Notification Service running on port ${port}`);
    console.log(`Swagger documentation available at http://localhost:${port}/api/docs`);
}

bootstrap();