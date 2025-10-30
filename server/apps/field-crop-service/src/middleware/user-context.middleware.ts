import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

export interface UserContext {
  id: string;
  tenantId: string;
  roles: string[];
  scopes: string[];
}

export interface AuthenticatedRequest extends Request {
  user?: UserContext;
}

@Injectable()
export class UserContextMiddleware implements NestMiddleware {
  use(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    // Log headers for debugging
    // Extract user context from headers set by API Gateway
    const userId = req.headers['x-user-id'] as string;
    const tenantId = req.headers['x-tenant-id'] as string;
    const roles = (req.headers['x-roles'] as string)?.split(',') || [];
    const scopes = (req.headers['x-scopes'] as string)?.split(',') || [];

    if (userId && tenantId) {
      req.user = {
        id: userId,
        tenantId: tenantId,
        roles,
        scopes,
      };
      // User context successfully set
    } else {
      console.log('UserContextMiddleware - Missing user context headers');
    }

    next();
  }
}
