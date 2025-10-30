import { Injectable, NestMiddleware, Logger, BadRequestException } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

// Extend Express Request interface to include user context
export interface UserContext {
  sub: string;          // User ID (from x-user-id)
  tenantId: string;     // Tenant ID (from x-tenant-id)
  roles: string[];      // User roles (from x-roles)
  scopes: string[];     // User scopes (from x-scopes)
}

declare global {
  namespace Express {
    interface Request {
      user?: UserContext;
    }
  }
}

@Injectable()
export class AuthMiddleware implements NestMiddleware {
  private readonly logger = new Logger(AuthMiddleware.name);

  use(req: Request, res: Response, next: NextFunction) {
    try {
      // Skip authentication for health endpoints
      if (req.path === '/health' || req.path === '/health/ready' || req.path === '/health/live') {
        return next();
      }

      // Extract authentication headers set by API Gateway
      const userId = req.headers['x-user-id'] as string;
      const tenantId = req.headers['x-tenant-id'] as string;
      const roles = req.headers['x-roles'] as string;
      const scopes = req.headers['x-scopes'] as string;

      // Validate required headers
      if (!userId || !tenantId) {
        this.logger.error('Missing required authentication headers', {
          hasUserId: !!userId,
          hasTenantId: !!tenantId,
          path: req.path,
          method: req.method,
        });
        throw new BadRequestException('Missing authentication context. Request must come through API Gateway.');
      }

      // Parse roles and scopes from comma-separated strings
      const parsedRoles = roles ? roles.split(',').filter(Boolean) : [];
      const parsedScopes = scopes ? scopes.split(',').filter(Boolean) : [];

      // Set user context on request
      req.user = {
        sub: userId,
        tenantId: tenantId,
        roles: parsedRoles,
        scopes: parsedScopes,
      };

      this.logger.debug('Authentication context set', {
        userId: req.user.sub,
        tenantId: req.user.tenantId,
        roles: req.user.roles,
        scopes: req.user.scopes,
        path: req.path,
        method: req.method,
      });

      next();
    } catch (error) {
      this.logger.error('Authentication middleware error', {
        error: error.message,
        path: req.path,
        method: req.method,
      });
      next(error);
    }
  }
}
