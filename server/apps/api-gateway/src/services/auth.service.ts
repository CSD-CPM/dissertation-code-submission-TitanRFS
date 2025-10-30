import { Injectable, UnauthorizedException } from '@nestjs/common';
import { HttpClientService } from './http-client.service';
import { IntrospectRequest, IntrospectResponse } from '../schemas/common.schemas';
import { logger } from '../utils/logger';

export interface UserContext {
  id: string;
  tenantId: string;
  roles: string[];
  scopes: string[];
}

@Injectable()
export class AuthService {
  private readonly logger = logger.child({ service: 'AuthService' });
  private readonly authServiceUrl: string;

  constructor(private readonly httpClient: HttpClientService) {
    this.authServiceUrl = process.env.AUTH_SERVICE_URL || 'http://auth-user-service:3001';
  }

  /**
   * Extract JWT token from Authorization header
   */
  extractTokenFromHeader(authHeader?: string): string | null {
    if (!authHeader || typeof authHeader !== 'string') {
      return null;
    }
    if (!authHeader.startsWith('Bearer ')) {
      return null;
    }
    return authHeader.substring(7);
  }

  /**
   * Validate JWT token via Auth service introspection
   */
  async validateToken(token: string): Promise<UserContext> {
    try {
      this.logger.debug('Validating token via Auth service');

      const introspectRequest: IntrospectRequest = { token };
      
      const response = await this.httpClient.post<IntrospectResponse>(
        `${this.authServiceUrl}/v1/auth/introspect`,
        introspectRequest,
        {
          timeout: 5000, // Quick timeout for auth validation
        },
      );

      if (response.status !== 200) {
        this.logger.warn('Auth service returned non-200 status', {
          status: response.status,
        });
        throw new UnauthorizedException('Token validation failed');
      }

      const introspectResult = response.data;

      if (!introspectResult.active) {
        this.logger.debug('Token is not active');
        throw new UnauthorizedException('Token is not active');
      }

      if (!introspectResult.sub || !introspectResult.tenantId) {
        this.logger.warn('Token missing required claims', {
          hasSub: !!introspectResult.sub,
          hasTenantId: !!introspectResult.tenantId,
        });
        throw new UnauthorizedException('Token missing required claims');
      }

      const userContext: UserContext = {
        id: introspectResult.sub,
        tenantId: introspectResult.tenantId,
        roles: introspectResult.roles || [],
        scopes: introspectResult.scopes || [],
      };

      this.logger.debug('Token validated successfully', {
        userId: userContext.id,
        tenantId: userContext.tenantId,
        roles: userContext.roles,
      });

      return userContext;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }

      this.logger.error('Token validation error', error);
      throw new UnauthorizedException('Token validation failed');
    }
  }

  /**
   * Check if user has required role
   */
  hasRole(userContext: UserContext, role: string): boolean {
    return userContext.roles.includes(role) || userContext.roles.includes('ADMIN');
  }

  /**
   * Check if user has any of the required roles
   */
  hasAnyRole(userContext: UserContext, roles: string[]): boolean {
    return roles.some(role => this.hasRole(userContext, role));
  }

  /**
   * Check if user has required scope/permission
   */
  hasScope(userContext: UserContext, scope: string): boolean {
    return userContext.scopes.includes(scope) || 
           userContext.scopes.includes('*') || 
           userContext.roles.includes('ADMIN');
  }

  /**
   * Check if user has any of the required scopes
   */
  hasAnyScope(userContext: UserContext, scopes: string[]): boolean {
    return scopes.some(scope => this.hasScope(userContext, scope));
  }
}