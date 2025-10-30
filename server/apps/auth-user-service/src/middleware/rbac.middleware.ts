import { Injectable, NestMiddleware, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { JwtService as CustomJwtService } from '../services/jwt.service';
import { UserService } from '../services/user.service';
import { logger } from '../utils/logger';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    tenantId: string;
    roles: string[];
    scopes: string[];
  };
}

@Injectable()
export class RBACMiddleware implements NestMiddleware {
  private readonly logger = logger.child({ middleware: 'RBACMiddleware' });

  constructor(
    private readonly jwtService: CustomJwtService,
    private readonly userService: UserService,
  ) {}

  async use(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      // Extract token from Authorization header
      const authHeader = req.headers.authorization;
      const token = this.jwtService.extractTokenFromHeader(authHeader);

      if (!token) {
        throw new UnauthorizedException('No token provided');
      }

      // Verify and decode token
      const payload = await this.jwtService.verifyToken(token);

      // Set user context in request
      req.user = {
        id: payload.sub,
        tenantId: payload.tenantId,
        roles: payload.roles,
        scopes: payload.scopes,
      };

      // Set headers for downstream services
      req.headers['x-user-id'] = payload.sub;
      req.headers['x-tenant-id'] = payload.tenantId;
      req.headers['x-roles'] = payload.roles.join(',');
      req.headers['x-scopes'] = payload.scopes.join(',');

      this.logger.debug('User authenticated', {
        userId: payload.sub,
        tenantId: payload.tenantId,
        roles: payload.roles,
      });

      next();
    } catch (error) {
      this.logger.warn('Authentication failed', { error: error.message });
      throw new UnauthorizedException('Invalid token');
    }
  }
}

/**
 * Decorator to require specific roles
 */
export function RequireRoles(...roles: string[]) {
  return function (target: any, propertyName: string, descriptor: PropertyDescriptor) {
    const method = descriptor.value;
    
    descriptor.value = async function (...args: any[]) {
      const req = args.find(arg => arg && arg.user) as AuthenticatedRequest;
      
      if (!req || !req.user) {
        throw new UnauthorizedException('User not authenticated');
      }

      const userRoles = req.user.roles;
      const hasRequiredRole = roles.some(role => 
        userRoles.includes(role) || userRoles.includes('ADMIN')
      );

      if (!hasRequiredRole) {
        logger.warn('Access denied - insufficient roles', {
          userId: req.user.id,
          userRoles,
          requiredRoles: roles,
        });
        throw new ForbiddenException('Insufficient permissions');
      }

      return method.apply(this, args);
    };
  };
}

/**
 * Decorator to require specific permissions
 */
export function RequirePermissions(...permissions: string[]) {
  return function (target: any, propertyName: string, descriptor: PropertyDescriptor) {
    const method = descriptor.value;
    
    descriptor.value = async function (...args: any[]) {
      const req = args.find(arg => arg && arg.user) as AuthenticatedRequest;
      
      if (!req || !req.user) {
        throw new UnauthorizedException('User not authenticated');
      }

      const userScopes = req.user.scopes;
      const hasAdminAccess = userScopes.includes('*') || req.user.roles.includes('ADMIN');
      
      if (hasAdminAccess) {
        return method.apply(this, args);
      }

      const hasRequiredPermission = permissions.some(permission => 
        userScopes.includes(permission)
      );

      if (!hasRequiredPermission) {
        logger.warn('Access denied - insufficient permissions', {
          userId: req.user.id,
          userScopes,
          requiredPermissions: permissions,
        });
        throw new ForbiddenException('Insufficient permissions');
      }

      return method.apply(this, args);
    };
  };
}

/**
 * Decorator to allow self-access (user can access their own resources)
 */
export function AllowSelfAccess(userIdParam: string = 'id') {
  return function (target: any, propertyName: string, descriptor: PropertyDescriptor) {
    const method = descriptor.value;
    
    descriptor.value = async function (...args: any[]) {
      const req = args.find(arg => arg && arg.user) as AuthenticatedRequest;
      const params = args.find(arg => arg && typeof arg === 'object' && arg[userIdParam]);
      
      if (!req || !req.user) {
        throw new UnauthorizedException('User not authenticated');
      }

      // Admin can access anything
      if (req.user.roles.includes('ADMIN')) {
        return method.apply(this, args);
      }

      // User can access their own resources
      if (params && params[userIdParam] === req.user.id) {
        return method.apply(this, args);
      }

      // Check if user has general access permissions
      const userScopes = req.user.scopes;
      const hasGeneralAccess = userScopes.includes('users:read') || userScopes.includes('*');
      
      if (!hasGeneralAccess) {
        logger.warn('Access denied - not self and no general permissions', {
          userId: req.user.id,
          targetUserId: params?.[userIdParam],
          userScopes,
        });
        throw new ForbiddenException('Insufficient permissions');
      }

      return method.apply(this, args);
    };
  };
}