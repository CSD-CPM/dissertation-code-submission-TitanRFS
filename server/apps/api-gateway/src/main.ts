import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { logger } from './utils/logger';
import { HttpExceptionFilter } from './filters/http-exception.filter';

async function bootstrap() {
  // Create Fastify-based NestJS application
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({ logger: false }), // Use custom logger
  );

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  // Note: Exception filter disabled - @fastify/cors handles CORS on all responses including errors
  // app.useGlobalFilters(new HttpExceptionFilter());

  // Register Fastify plugins
  await app.register(require('@fastify/helmet'), {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: [`'self'`],
        styleSrc: [`'self'`, `'unsafe-inline'`],
        scriptSrc: [`'self'`],
        imgSrc: [`'self'`, 'data:', 'validator.swagger.io'],
        connectSrc: [`'self'`],
      },
    },
  });

  // CORS Configuration
  const allowedOrigins = [
    'http://localhost:3008', // Frontend development server
    'http://localhost:3009', // Alternative frontend port
    'http://localhost:3000',  // API Gateway docs
    'http://localhost:8080',  // Potential other frontend
  ];

  // Add production frontend URLs from environment variable
  if (process.env.FRONTEND_URLS) {
    const frontendUrls = process.env.FRONTEND_URLS.split(',').map(url => url.trim());
    allowedOrigins.push(...frontendUrls);
  }

  await app.register(require('@fastify/cors'), {
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps or curl)
      if (!origin) {
        callback(null, true);
        return;
      }

      // Check if origin is in allowed list
      if (allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      // Allow Vercel preview deployments
      if (origin.includes('vercel.app')) {
        callback(null, true);
        return;
      }

      // Allow custom domain
      if (origin.includes('agrimanager.software')) {
        callback(null, true);
        return;
      }

      // Allow GKE IP (for direct access)
      if (origin.startsWith('http://34.96.100.102') || origin.startsWith('https://34.96.100.102')) {
        callback(null, true);
        return;
      }

      // In development, allow all
      if (process.env.NODE_ENV !== 'production') {
        callback(null, true);
        return;
      }

      // Otherwise reject
      callback(new Error('Not allowed by CORS'), false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-trace-id', 'x-user-id', 'x-tenant-id'],
  });

  // Trust proxy for rate limiting and IP detection
  app.getHttpAdapter().getInstance().addHook('onRequest', async (request, reply) => {
    // Set real IP from proxy headers
    const forwarded = request.headers['x-forwarded-for'];
    const realIp = request.headers['x-real-ip'];

    if (forwarded && typeof forwarded === 'string') {
      (request as any).realIp = forwarded.split(',')[0].trim();
    } else if (realIp && typeof realIp === 'string') {
      (request as any).realIp = realIp;
    } else {
      (request as any).realIp = request.ip;
    }
  });

  // API versioning
  app.setGlobalPrefix('');

  // Swagger documentation
  if (process.env.NODE_ENV !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('AgriManager API Gateway')
      .setDescription('API Gateway for AgriManager Microservices')
      .setVersion('1.0')
      .addBearerAuth()
      .addTag('health', 'Health check endpoints')
      .addTag('proxy', 'Proxied microservice endpoints')
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('docs', app, document);
  }

  const port = process.env.PORT || 3000;
  await app.listen(port, '0.0.0.0');

  logger.info('API Gateway started', {
    port,
    environment: process.env.NODE_ENV,
    version: process.env.SERVICE_VERSION || '1.0.0',
    docs: process.env.NODE_ENV !== 'production' ? `http://localhost:${port}/docs` : 'disabled',
  });
}

bootstrap().catch((error) => {
  logger.error('Failed to start API Gateway', error);
  process.exit(1);
});