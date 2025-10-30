import { Injectable, NestMiddleware, UnauthorizedException } from '@nestjs/common';
import { FastifyRequest, FastifyReply } from 'fastify';
import { AuthService, UserContext } from '../services/auth.service';
import { TracingService } from '../utils/tracing';
import { logger } from '../utils/logger';

export interface AuthenticatedRequest extends FastifyRequest {
  user?: UserContext;
  traceId?: string;
}

@Injectable()
export class AuthMiddleware implements NestMiddleware {
  private readonly logger = logger.child({ middleware: 'AuthMiddleware' });

  constructor(private readonly authService: AuthService) {}

  async use(req: AuthenticatedRequest, res: FastifyReply, next: Function) {
    // Extract path early for safe usage throughout the function
    // Use originalUrl to get the full path, not the route-relative path
    const fullUrl = (req as any).originalUrl || req.url || '/';
    const requestPath = fullUrl.split('?')[0] || '/';
    
    try {
      // Extract or generate trace ID
      const traceId = TracingService.extractTraceId(req.headers);
      req.traceId = traceId;

      // Note: Response headers will be set in the controller, not here
      // Skip authentication for health endpoints, docs, public auth endpoints, and OPTIONS requests
      // DEVELOPMENT: Also skip auth for stock endpoints to allow frontend testing
      if (req.method === 'OPTIONS' ||
          requestPath.startsWith('/health') || 
          requestPath.startsWith('/info') ||
          requestPath.startsWith('/docs') ||
          requestPath === '/' ||
          requestPath === '/v1/auth/login' ||
          requestPath === '/v1/auth/register' ||
          requestPath.startsWith('/v1/stock') ||
          requestPath.startsWith('/v1/inventory') ||
          requestPath.startsWith('/v1/weather') ||
          requestPath.startsWith('/v1/weather-data') ||
          requestPath.startsWith('/v1/field-weather') ||
          requestPath.startsWith('/v1/alerts') ||
          requestPath.startsWith('/v1/location-links')) {
        this.logger.info('Skipping authentication for public endpoint or OPTIONS request', {
          path: requestPath,
          method: req.method,
          traceId
        });
        return next();
      }

      this.logger.info('Processing authentication for protected endpoint', {
        path: requestPath,
        method: req.method,
        traceId
      });

      // Extract token from Authorization header
      const authHeader = req.headers.authorization;
      // Ensure authHeader is a string (could be array if multiple headers)
      const authHeaderString = Array.isArray(authHeader) ? authHeader[0] : authHeader;
      const token = this.authService.extractTokenFromHeader(authHeaderString);

      if (!token) {
        this.logger.warn('No token provided', { 
          path: requestPath, 
          method: req.method,
          traceId 
        });
        throw new UnauthorizedException('No token provided');
      }

      // Validate token via Auth service
      const userContext = await this.authService.validateToken(token);

      // Set user context in request
      req.user = userContext;

      // Set headers for downstream services
      req.headers['x-user-id'] = userContext.id;
      req.headers['x-tenant-id'] = userContext.tenantId;
      req.headers['x-roles'] = userContext.roles.join(',');
      req.headers['x-scopes'] = userContext.scopes.join(',');
      req.headers['x-request-id'] = traceId;

      this.logger.debug('User authenticated and headers set', {
        userId: userContext.id,
        tenantId: userContext.tenantId,
        roles: userContext.roles,
        path: requestPath,
        method: req.method,
        traceId,
        headersSet: {
          'x-user-id': req.headers['x-user-id'],
          'x-tenant-id': req.headers['x-tenant-id'],
          'x-roles': req.headers['x-roles'],
          'x-scopes': req.headers['x-scopes'],
          'x-request-id': req.headers['x-request-id']
        }
      });

      next();
    } catch (error) {
      this.logger.warn('Authentication failed', {
        error: error.message,
        path: requestPath,
        method: req.method,
        traceId: req.traceId,
      });

      if (error instanceof UnauthorizedException) {
        throw error;
      }

      throw new UnauthorizedException('Authentication failed');
    }
  }
}