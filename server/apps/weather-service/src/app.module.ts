import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { CacheModule } from '@nestjs/cache-manager';
import { redisStore } from 'cache-manager-redis-store';
import databaseConfig from './config/database.config';
import weatherConfig from './config/weather.config';
import { LocationLinkModule } from './modules/location-link.module';
import { WeatherModule } from './modules/weather.module';
import { WeatherDataModule } from './modules/weather-data.module';
import { WeatherSchedulerModule } from './modules/weather-scheduler.module';
import { FieldNotificationModule } from './modules/field-notification.module';
import { HealthModule } from './modules/health.module';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            load: [databaseConfig, weatherConfig],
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
                const store = await redisStore({
                    socket: {
                        host: process.env.REDIS_HOST || 'localhost',
                        port: parseInt(process.env.REDIS_PORT || '6379'),
                    },
                    password: process.env.REDIS_PASSWORD,
                    database: parseInt(process.env.REDIS_DB || '2'),
                });

                return {
                    store: store as any,
                    ttl: parseInt(process.env.CACHE_TTL || '3600'), // 1 hour default TTL
                };
            },
        }),
        LocationLinkModule,
        WeatherModule,
        WeatherDataModule,
        WeatherSchedulerModule,
        FieldNotificationModule,
        HealthModule,
    ],
})
export class AppModule { }