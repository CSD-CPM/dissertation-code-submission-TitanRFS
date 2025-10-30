import { registerAs } from '@nestjs/config';
import { CacheModuleOptions } from '@nestjs/cache-manager';
import { redisStore } from 'cache-manager-redis-store';

export default registerAs(
    'redis',
    (): CacheModuleOptions => ({
        store: redisStore as any,
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT, 10) || 6379,
        password: process.env.REDIS_PASSWORD,
        db: parseInt(process.env.REDIS_DB, 10) || 2, // Use different DB for weather service
        ttl: parseInt(process.env.CACHE_TTL, 10) || 3600, // 1 hour default TTL
    }),
);