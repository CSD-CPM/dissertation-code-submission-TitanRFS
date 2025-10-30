import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { createClient, RedisClientType } from 'redis';
import { logger } from '../utils/logger';

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetTime: number;
  total: number;
}

@Injectable()
export class RateLimitService {
  private readonly logger = logger.child({ service: 'RateLimitService' });
  private redisClient: RedisClientType;
  private isConnected = false;

  constructor() {
    this.initializeRedis();
  }

  private async initializeRedis() {
    try {
      const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
      this.redisClient = createClient({ url: redisUrl });

      this.redisClient.on('error', (error) => {
        this.logger.error('Redis connection error', error);
        this.isConnected = false;
      });

      this.redisClient.on('connect', () => {
        this.logger.info('Connected to Redis');
        this.isConnected = true;
      });

      await this.redisClient.connect();
    } catch (error) {
      this.logger.error('Failed to initialize Redis', error);
      this.isConnected = false;
    }
  }

  /**
   * Check rate limit for a given key
   */
  async checkRateLimit(
    key: string,
    windowMs: number,
    maxRequests: number,
  ): Promise<RateLimitResult> {
    if (!this.isConnected) {
      // If Redis is not available, allow the request
      this.logger.warn('Redis not available, allowing request', { key });
      return {
        allowed: true,
        remaining: maxRequests - 1,
        resetTime: Date.now() + windowMs,
        total: maxRequests,
      };
    }

    try {
      const now = Date.now();
      const windowStart = now - windowMs;

      // Use Redis sorted set to track requests in the time window
      const multi = this.redisClient.multi();

      // Remove expired entries
      multi.zRemRangeByScore(key, 0, windowStart);

      // Count current requests in window
      multi.zCard(key);

      // Add current request
      multi.zAdd(key, { score: now, value: `${now}-${Math.random()}` });

      // Set expiry for the key
      multi.expire(key, Math.ceil(windowMs / 1000));

      const results = await multi.exec();
      const currentCount = (results[1] as number) + 1; // +1 for the request we just added

      const remaining = Math.max(0, maxRequests - currentCount);
      const resetTime = now + windowMs;

      const result: RateLimitResult = {
        allowed: currentCount <= maxRequests,
        remaining,
        resetTime,
        total: maxRequests,
      };

      if (!result.allowed) {
        this.logger.warn('Rate limit exceeded', {
          key,
          currentCount,
          maxRequests,
          windowMs,
        });
      }

      return result;
    } catch (error) {
      this.logger.error('Rate limit check failed', error, { key });

      // If Redis operation fails, allow the request
      return {
        allowed: true,
        remaining: maxRequests - 1,
        resetTime: Date.now() + windowMs,
        total: maxRequests,
      };
    }
  }

  /**
   * Check global rate limit by IP
   */
  async checkGlobalRateLimit(ip: string): Promise<RateLimitResult> {
    const windowMs = parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'); // 15 minutes
    const maxRequests = parseInt(process.env.RATE_LIMIT_MAX || '100');

    return this.checkRateLimit(`global:${ip}`, windowMs, maxRequests);
  }

  /**
   * Check user-specific rate limit
   */
  async checkUserRateLimit(userId: string): Promise<RateLimitResult> {
    const windowMs = parseInt(process.env.USER_RATE_LIMIT_WINDOW_MS || '60000'); // 1 minute
    const maxRequests = parseInt(process.env.USER_RATE_LIMIT_MAX || '60'); // 60 requests per minute

    return this.checkRateLimit(`user:${userId}`, windowMs, maxRequests);
  }

  /**
   * Check endpoint-specific rate limit
   */
  async checkEndpointRateLimit(
    ip: string,
    endpoint: string,
    windowMs: number = 60000,
    maxRequests: number = 10,
  ): Promise<RateLimitResult> {
    return this.checkRateLimit(`endpoint:${endpoint}:${ip}`, windowMs, maxRequests);
  }

  /**
   * Apply rate limiting and throw exception if exceeded
   */
  async applyRateLimit(
    key: string,
    windowMs: number,
    maxRequests: number,
    message?: string,
  ): Promise<void> {
    const result = await this.checkRateLimit(key, windowMs, maxRequests);

    if (!result.allowed) {
      throw new HttpException({
        message: message || 'Too many requests',
        retryAfter: Math.ceil((result.resetTime - Date.now()) / 1000),
        limit: result.total,
        remaining: result.remaining,
        resetTime: result.resetTime,
      }, HttpStatus.TOO_MANY_REQUESTS);
    }
  }

  /**
   * Get rate limit headers for response
   */
  getRateLimitHeaders(result: RateLimitResult): Record<string, string> {
    return {
      'X-RateLimit-Limit': result.total.toString(),
      'X-RateLimit-Remaining': result.remaining.toString(),
      'X-RateLimit-Reset': Math.ceil(result.resetTime / 1000).toString(),
    };
  }

  /**
   * Clean up Redis connection
   */
  async onModuleDestroy() {
    if (this.redisClient && this.isConnected) {
      await this.redisClient.quit();
    }
  }
}