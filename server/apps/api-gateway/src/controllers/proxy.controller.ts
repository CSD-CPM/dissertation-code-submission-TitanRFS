import {
  Controller,
  All,
  Req,
  Res,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { 
  ApiTags, 
  ApiOperation, 
  ApiResponse, 
  ApiBearerAuth,
  ApiHeader,
  ApiExcludeEndpoint
} from '@nestjs/swagger';
import { FastifyRequest, FastifyReply } from 'fastify';
import { ProxyService } from '../services/proxy.service';
import { RateLimitService } from '../services/rate-limit.service';
import { ErrorHandlerService } from '../services/error-handler.service';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { logger } from '../utils/logger';

@ApiTags('API Gateway')
@Controller('v1')
export class ProxyController {
  private readonly logger = logger.child({ controller: 'ProxyController' });

  constructor(
    private readonly proxyService: ProxyService,
    private readonly rateLimitService: RateLimitService,
    private readonly errorHandler: ErrorHandlerService,
  ) {}

  @All('*')
  @ApiExcludeEndpoint() // Exclude this catch-all endpoint from Swagger as it proxies all other APIs
  async proxyRequest(
    @Req() req: AuthenticatedRequest,
    @Res() res: FastifyReply,
  ): Promise<void> {
    const startTime = Date.now();
    const traceId = req.traceId || 'unknown';
    const method = req.method;
    // Use req.url to get the full path including query params, then extract just the path
    const fullUrl = req.url || '/';
    const path = fullUrl.split('?')[0] || '/';
    const ip = req.ip || req.connection.remoteAddress || 'unknown';
    
    // Debug logging
    this.logger.debug('Request path debugging', {
      'req.url': req.url,
      'calculated path': path,
      method,
      traceId,
    });

    try {
      // Apply rate limiting
      await this.applyRateLimiting(req, ip, path);

      this.logger.debug('About to proxy request', { method, path, traceId });

      // Proxy the request
      const proxyResponse = await this.proxyService.proxyRequest(
        req,
        method,
        path,
        req.body,
      );

      this.logger.debug('Proxy response received', { 
        status: proxyResponse.status, 
        hasData: !!proxyResponse.data,
        traceId 
      });

      // Check if this is actually an error status  
      if (proxyResponse.status >= 400) {
        // Manually throw error to go through proper error handling
        const error = new Error('Downstream service error');
        (error as any).response = {
          status: proxyResponse.status,
          data: proxyResponse.data,
          headers: proxyResponse.headers
        };
        throw error;
      }

      // Set response headers (Fastify style)
      if (proxyResponse.headers) {
        Object.entries(proxyResponse.headers).forEach(([key, value]) => {
          if (typeof value === 'string' || typeof value === 'number') {
            res.header(key, value);
          }
        });
      }

      // Add rate limit headers if available (Fastify style)
      if (req.user) {
        const rateLimitResult = await this.rateLimitService.checkUserRateLimit(req.user.id);
        const rateLimitHeaders = this.rateLimitService.getRateLimitHeaders(rateLimitResult);
        Object.entries(rateLimitHeaders).forEach(([key, value]) => {
          if (typeof value === 'string' || typeof value === 'number') {
            res.header(key, value);
          }
        });
      }

      // Add trace ID to response (Fastify style)
      res.header('x-trace-id', traceId);

      // Log successful request
      const duration = Date.now() - startTime;
      this.logger.info('Request completed successfully', {
        method,
        path,
        status: proxyResponse.status,
        duration,
        traceId,
        userId: req.user?.id,
        tenantId: req.user?.tenantId,
      });

      // Send response (Fastify style)
      res.status(proxyResponse.status).send(proxyResponse.data);
    } catch (error) {
      await this.handleError(error, req, res, path, startTime);
    }
  }

  /**
   * Apply rate limiting based on request context
   */
  private async applyRateLimiting(req: AuthenticatedRequest, ip: string, path: string): Promise<void> {
    // TEMPORARILY DISABLED FOR DEVELOPMENT
    this.logger.debug('Rate limiting disabled for development', { path, ip });
    return;
    
    try {
      // Global rate limiting by IP
      const globalResult = await this.rateLimitService.checkGlobalRateLimit(ip);
      if (!globalResult.allowed) {
        throw new HttpException(
          this.errorHandler.createRateLimitError(
            Math.ceil((globalResult.resetTime - Date.now()) / 1000),
            globalResult.total,
            globalResult.remaining,
            req.traceId || 'unknown',
          ),
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      // User-specific rate limiting (if authenticated)
      if (req.user) {
        const userResult = await this.rateLimitService.checkUserRateLimit(req.user.id);
        if (!userResult.allowed) {
          throw new HttpException(
            this.errorHandler.createRateLimitError(
              Math.ceil((userResult.resetTime - Date.now()) / 1000),
              userResult.total,
              userResult.remaining,
              req.traceId || 'unknown',
            ),
            HttpStatus.TOO_MANY_REQUESTS,
          );
        }
      }

      // Endpoint-specific rate limiting for sensitive operations
      if (this.isSensitiveEndpoint(path)) {
        await this.rateLimitService.applyRateLimit(
          `sensitive:${path}:${ip}`,
          60000, // 1 minute window
          5, // 5 requests per minute
          'Too many requests to sensitive endpoint',
        );
      }
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      
      // If rate limiting fails, log but don't block the request
      this.logger.warn('Rate limiting check failed', {
        error: error.message,
        path: path, // Use the calculated path variable
        traceId: req.traceId,
      });
    }
  }

  /**
   * Handle errors and send appropriate response
   */
  private async handleError(
    error: any,
    req: AuthenticatedRequest,
    res: FastifyReply,
    path: string,
    startTime: number,
  ): Promise<void> {
    const duration = Date.now() - startTime;
    const traceId = req.traceId || 'unknown';

    const errorContext = {
      traceId,
      userId: req.user?.id,
      tenantId: req.user?.tenantId,
      path: path, // Use the calculated path variable
      method: req.method,
    };

    // Log the error
    this.errorHandler.logError(error, errorContext);

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let errorResponse;

    if (error instanceof HttpException) {
      // NestJS HTTP exceptions
      status = error.getStatus();
      const exceptionResponse = error.getResponse();
      
      if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        errorResponse = exceptionResponse;
      } else {
        errorResponse = this.errorHandler.createErrorFromStatus(status, errorContext);
      }
    } else if (error?.response?.status) {
      // Axios/HTTP errors from downstream services
      status = error.response.status;
      errorResponse = this.errorHandler.normalizeError(error.response.data, errorContext);
    } else {
      // Unknown errors
      errorResponse = this.errorHandler.normalizeError(error, errorContext);
    }

    // Ensure error response has trace ID
    if (typeof errorResponse === 'object' && errorResponse !== null) {
      if (!errorResponse.error?.traceId) {
        if (errorResponse.error && typeof errorResponse.error === 'object') {
          errorResponse.error.traceId = traceId;
        } else {
          errorResponse = {
            error: {
              ...(typeof errorResponse === 'object' ? errorResponse : { message: String(errorResponse) }),
              traceId,
            },
          };
        }
      }
    } else {
      // Handle string error responses
      errorResponse = {
        error: {
          message: String(errorResponse),
          traceId,
        },
      };
    }

    // Add trace ID to response headers (Fastify style)
    if (res && !res.sent) {
      res.header('x-trace-id', traceId);
    }

    // Log request completion with error
    this.logger.warn('Request completed with error', {
      method: req.method,
      path: path, // Use the path parameter
      status,
      duration,
      traceId,
      userId: req.user?.id,
      tenantId: req.user?.tenantId,
    });

    // Send error response (Fastify style)
    if (res && !res.sent) {
      res.status(status).send(errorResponse);
    }
  }

  /**
   * Check if endpoint is sensitive and needs stricter rate limiting
   */
  private isSensitiveEndpoint(path: string): boolean {
    if (!path || typeof path !== 'string') {
      return false;
    }
    
    const sensitivePatterns = [
      '/auth/login',
      '/auth/register',
      '/auth/refresh',
      '/users',
      '/roles',
      '/permissions',
    ];

    return sensitivePatterns.some(pattern => path.includes(pattern));
  }
}