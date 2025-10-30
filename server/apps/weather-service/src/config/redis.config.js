"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const config_1 = require("@nestjs/config");
const cache_manager_redis_store_1 = require("cache-manager-redis-store");
exports.default = (0, config_1.registerAs)('redis', () => ({
    store: cache_manager_redis_store_1.redisStore,
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT, 10) || 6379,
    password: process.env.REDIS_PASSWORD,
    db: parseInt(process.env.REDIS_DB, 10) || 2, // Use different DB for weather service
    ttl: parseInt(process.env.CACHE_TTL, 10) || 3600, // 1 hour default TTL
    max: parseInt(process.env.CACHE_MAX_ITEMS, 10) || 1000,
}));
//# sourceMappingURL=redis.config.js.map