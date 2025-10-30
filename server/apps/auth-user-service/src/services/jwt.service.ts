import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService as NestJwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { JWTPayload } from '../schemas/auth.schemas';
import { User } from '../entities/user.entity';
import { logger } from '../utils/logger';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

@Injectable()
export class JwtService {
  private readonly logger = logger.child({ service: 'JwtService' });
  private readonly publicKey: string;
  private readonly privateKey: string;
  private readonly issuer: string;
  private readonly accessTokenExpiry: string;
  private readonly refreshTokenExpiry: string;

  constructor(
    private readonly nestJwtService: NestJwtService,
    private readonly configService: ConfigService,
  ) {
    // Use app config which handles fallbacks properly
    const jwtConfig = this.configService.get('jwt');
    this.publicKey = jwtConfig?.publicKey || this.configService.get<string>('JWT_SECRET', 'fallback-key');
    this.privateKey = jwtConfig?.privateKey || this.configService.get<string>('JWT_SECRET', 'fallback-key');
    this.issuer = jwtConfig?.issuer || 'auth-user-service';
    this.accessTokenExpiry = jwtConfig?.accessTokenExpiry || '15m';
    this.refreshTokenExpiry = jwtConfig?.refreshTokenExpiry || '7d';

    if (!this.publicKey || !this.privateKey) {
      throw new Error('JWT keys are not configured');
    }
  }

  /**
   * Generate access and refresh token pair
   */
  async generateTokenPair(user: User, roles: string[]): Promise<TokenPair> {
    const payload: Omit<JWTPayload, 'exp' | 'iat'> = {
      sub: user.id,
      tenantId: user.tenantId,
      roles,
      scopes: this.generateScopes(roles),
    };

    try {
      const [accessToken, refreshToken] = await Promise.all([
        this.generateAccessToken(payload),
        this.generateRefreshToken(payload),
      ]);

      // Calculate expiry time in seconds
      const expiresIn = this.parseExpiryToSeconds(this.accessTokenExpiry);

      this.logger.info('Token pair generated successfully', {
        userId: user.id,
        tenantId: user.tenantId,
        roles,
      });

      return {
        accessToken,
        refreshToken,
        expiresIn,
      };
    } catch (error) {
      this.logger.error('Failed to generate token pair', error, {
        userId: user.id,
        tenantId: user.tenantId,
      });
      throw new Error('Token generation failed');
    }
  }

  /**
   * Generate access token
   */
  private async generateAccessToken(payload: Omit<JWTPayload, 'exp' | 'iat'>): Promise<string> {
    return this.nestJwtService.signAsync(payload, {
      secret: this.privateKey,
      algorithm: 'HS256',
      expiresIn: this.accessTokenExpiry,
      issuer: this.issuer,
    });
  }

  /**
   * Generate refresh token
   */
  private async generateRefreshToken(payload: Omit<JWTPayload, 'exp' | 'iat'>): Promise<string> {
    return this.nestJwtService.signAsync(
      { ...payload, type: 'refresh' },
      {
        secret: this.privateKey,
        algorithm: 'HS256',
        expiresIn: this.refreshTokenExpiry,
        issuer: this.issuer,
      },
    );
  }

  /**
   * Verify and decode JWT token
   */
  async verifyToken(token: string): Promise<JWTPayload> {
    try {
      const payload = await this.nestJwtService.verifyAsync<JWTPayload>(token, {
        secret: this.publicKey,
        algorithms: ['HS256'],
        issuer: this.issuer,
      });

      this.logger.debug('Token verified successfully', {
        sub: payload.sub,
        tenantId: payload.tenantId,
      });

      return payload;
    } catch (error) {
      this.logger.warn('Token verification failed', { error: error.message });
      throw new UnauthorizedException('Invalid token');
    }
  }

  /**
   * Extract token from Authorization header
   */
  extractTokenFromHeader(authHeader?: string): string | null {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }
    return authHeader.substring(7);
  }

  /**
   * Generate scopes based on roles
   */
  private generateScopes(roles: string[]): string[] {
    const scopeMap: Record<string, string[]> = {
      ADMIN: ['*'],
      MANAGER: ['users:read', 'users:write', 'roles:read', 'audit:read'],
      WORKER: ['users:read:self'],
      AGRONOMIST: ['users:read:self'],
      ACCOUNTANT: ['users:read:self'],
      VIEWER: ['users:read:self'],
    };

    const scopes = new Set<string>();
    
    for (const role of roles) {
      const roleScopes = scopeMap[role] || [];
      roleScopes.forEach(scope => scopes.add(scope));
    }

    return Array.from(scopes);
  }

  /**
   * Parse expiry string to seconds
   */
  private parseExpiryToSeconds(expiry: string): number {
    const match = expiry.match(/^(\d+)([smhd])$/);
    if (!match) return 900; // Default 15 minutes

    const value = parseInt(match[1]);
    const unit = match[2];

    switch (unit) {
      case 's': return value;
      case 'm': return value * 60;
      case 'h': return value * 3600;
      case 'd': return value * 86400;
      default: return 900;
    }
  }
}