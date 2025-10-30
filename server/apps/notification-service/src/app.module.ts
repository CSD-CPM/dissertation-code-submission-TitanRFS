import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { CacheModule } from '@nestjs/cache-manager';
import { redisStore } from 'cache-manager-redis-yet';
import databaseConfig from './config/database.config';
import { TemplateModule } from './modules/template.module';
import { SubscriptionModule } from './modules/subscription.module';
import { NotificationModule } from './modules/notification.module';
import { DeliveryModule } from './modules/delivery.module';
import { MessagingModule } from './modules/messaging.module';
import { HealthModule } from './modules/health.module';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            load: [databaseConfig],
            envFilePath: ['.env.local', '.env'],
        }),
        MongooseModule.forRootAsync({
            inject: [ConfigService],
            useFactory: (configService: ConfigService) => ({
                uri: configService.get('database.mongodb.uri'),
                ...configService.get('database.mongodb.options'),
            }),
        }),
        CacheModule.registerAsync({
            isGlobal: true,
            useFactory: async () => {
                const redisConfig: any = {
                    socket: {
                        host: process.env.REDIS_HOST || 'localhost',
                        port: parseInt(process.env.REDIS_PORT || '6379'),
                    },
                    database: parseInt(process.env.REDIS_DB || '1'),
                };

                // Only add password if it's provided and not empty
                if (process.env.REDIS_PASSWORD && process.env.REDIS_PASSWORD.trim() !== '') {
                    redisConfig.password = process.env.REDIS_PASSWORD;
                }

                const store = await redisStore(redisConfig);

                return {
                    store: store as any,
                    ttl: parseInt(process.env.CACHE_TTL || '300'), // 5 minutes default TTL
                };
            },
        }),
        TemplateModule,
        SubscriptionModule,
        NotificationModule,
        DeliveryModule,
        MessagingModule,
        HealthModule,
    ],
})
export class AppModule { }