import { registerAs } from '@nestjs/config';
import { CacheModuleOptions } from '@nestjs/cache-manager';
import { redisStore } from 'cache-manager-redis-yet';

export default registerAs(
    'redis',
    (): CacheModuleOptions => ({
        store: redisStore as any,
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT, 10) || 6379,
        password: process.env.REDIS_PASSWORD,
        db: parseInt(process.env.REDIS_DB, 10) || 1, // Use DB 1 for notification service
        ttl: parseInt(process.env.CACHE_TTL, 10) || 300, // 5 minutes default TTL
        max: parseInt(process.env.CACHE_MAX_ITEMS, 10) || 100,
    }),
);