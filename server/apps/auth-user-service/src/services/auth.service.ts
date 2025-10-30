import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';
import { RefreshToken } from '../entities/refresh-token.entity';
import { UserService } from './user.service';
import { PasswordService } from './password.service';
import { JwtService, TokenPair } from './jwt.service';
import { AuditService } from './audit.service';
import { 
  RegisterRequest, 
  LoginRequest, 
  AuthResponse,
  IntrospectResponse,
  RefreshTokenRequest 
} from '../schemas/auth.schemas';
import { logger } from '../utils/logger';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class AuthService {
  private readonly logger = logger.child({ service: 'AuthService' });

  constructor(
    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepository: Repository<RefreshToken>,
    private readonly userService: UserService,
    private readonly passwordService: PasswordService,
    private readonly jwtService: JwtService,
    private readonly auditService: AuditService,
  ) {}

  /**
   * Register a new user
   */
  async register(
    registerDto: RegisterRequest,
    tenantId: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<AuthResponse> {
    this.logger.info('User registration attempt', { 
      email: registerDto.email, 
      tenantId 
    });

    // Create user (skip audit for system registration)
    const userResponse = await this.userService.createUser(
      registerDto,
      tenantId,
      null, // No audit for system registration
    );

    // Get full user entity for token generation
    const user = await this.userService.findById(userResponse.id, tenantId);
    if (!user) {
      throw new Error('Failed to retrieve created user');
    }

    // Get user roles
    const roles = await this.userService.getUserRoles(user.id, tenantId);

    // Generate tokens
    const tokens = await this.jwtService.generateTokenPair(user, roles);

    // Store refresh token
    await this.storeRefreshToken(user.id, tenantId, tokens.refreshToken);

    // Log successful registration
    await this.auditService.logEvent({
      actorId: user.id,
      tenantId,
      action: 'USER_REGISTERED',
      entityType: 'User',
      entityId: user.id,
      ipAddress,
      userAgent,
    });

    this.logger.info('User registered successfully', { 
      userId: user.id, 
      email: user.email,
      tenantId 
    });

    return {
      user: userResponse,
      tokens,
    };
  }

  /**
   * Authenticate user login
   */
  async login(
    loginDto: LoginRequest,
    tenantId: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<AuthResponse> {
    this.logger.info('User login attempt', { 
      email: loginDto.email, 
      tenantId 
    });

    // Find user
    const user = await this.userService.findByEmail(loginDto.email, tenantId);
    if (!user) {
      this.logger.warn('Login attempt with non-existent email', { 
        email: loginDto.email, 
        tenantId 
      });
      throw new UnauthorizedException('Invalid credentials');
    }

    // Check if user is locked
    if (user.isLocked) {
      this.logger.warn('Login attempt on locked account', { 
        userId: user.id, 
        tenantId 
      });
      throw new UnauthorizedException('Account is locked');
    }

    // Check if user is active
    if (!user.isActive) {
      this.logger.warn('Login attempt on inactive account', { 
        userId: user.id, 
        tenantId 
      });
      throw new UnauthorizedException('Account is inactive');
    }

    // Verify password
    const isPasswordValid = await this.passwordService.verifyPassword(
      loginDto.password,
      user.passwordHash,
    );

    if (!isPasswordValid) {
      await this.userService.handleFailedLogin(user.id, tenantId);
      
      this.logger.warn('Login attempt with invalid password', { 
        userId: user.id, 
        tenantId 
      });
      
      throw new UnauthorizedException('Invalid credentials');
    }

    // Handle successful login
    await this.userService.handleSuccessfulLogin(user.id, tenantId);

    // Get user roles
    const roles = await this.userService.getUserRoles(user.id, tenantId);

    // Generate tokens
    const tokens = await this.jwtService.generateTokenPair(user, roles);

    // Store refresh token
    await this.storeRefreshToken(user.id, tenantId, tokens.refreshToken);

    // Log successful login
    await this.auditService.logEvent({
      actorId: user.id,
      tenantId,
      action: 'USER_LOGIN',
      entityType: 'User',
      entityId: user.id,
      ipAddress,
      userAgent,
    });

    this.logger.info('User logged in successfully', { 
      userId: user.id, 
      email: user.email,
      tenantId 
    });

    const userResponse = await this.userService.findById(user.id, tenantId);
    
    return {
      user: {
        id: userResponse.id,
        tenantId: userResponse.tenantId,
        email: userResponse.email,
        firstName: userResponse.firstName,
        lastName: userResponse.lastName,
        status: userResponse.status,
        locale: userResponse.locale,
        lastLoginAt: userResponse.lastLoginAt,
        failedLoginAttempts: userResponse.failedLoginAttempts,
        lockedUntil: userResponse.lockedUntil,
        createdAt: userResponse.createdAt,
        updatedAt: userResponse.updatedAt,
      },
      tokens,
    };
  }

  /**
   * Refresh access token
   */
  async refreshToken(
    refreshTokenDto: RefreshTokenRequest,
    tenantId: string,
  ): Promise<TokenPair> {
    this.logger.debug('Token refresh attempt', { tenantId });

    // Find refresh token in database
    const storedToken = await this.refreshTokenRepository.findOne({
      where: { token: refreshTokenDto.refreshToken, tenantId },
      relations: ['user'],
    });

    if (!storedToken || !storedToken.isValid) {
      this.logger.warn('Invalid refresh token used', { tenantId });
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Verify JWT token
    try {
      await this.jwtService.verifyToken(refreshTokenDto.refreshToken);
    } catch (error) {
      this.logger.warn('Expired or invalid refresh token', { tenantId });
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Get user roles
    const roles = await this.userService.getUserRoles(storedToken.user.id, tenantId);

    // Generate new token pair
    const tokens = await this.jwtService.generateTokenPair(storedToken.user, roles);

    // Revoke old refresh token
    storedToken.isRevoked = true;
    storedToken.revokedAt = new Date();
    await this.refreshTokenRepository.save(storedToken);

    // Store new refresh token
    await this.storeRefreshToken(storedToken.user.id, tenantId, tokens.refreshToken);

    this.logger.info('Token refreshed successfully', { 
      userId: storedToken.user.id, 
      tenantId 
    });

    return tokens;
  }

  /**
   * Logout user by revoking refresh token
   */
  async logout(
    refreshTokenDto: RefreshTokenRequest,
    tenantId: string,
    userId?: string,
  ): Promise<void> {
    this.logger.info('User logout attempt', { tenantId, userId });

    const storedToken = await this.refreshTokenRepository.findOne({
      where: { token: refreshTokenDto.refreshToken, tenantId },
    });

    if (storedToken) {
      storedToken.isRevoked = true;
      storedToken.revokedAt = new Date();
      storedToken.revokedBy = userId;
      await this.refreshTokenRepository.save(storedToken);

      // Log logout event
      if (userId) {
        await this.auditService.logEvent({
          actorId: userId,
          tenantId,
          action: 'USER_LOGOUT',
          entityType: 'User',
          entityId: userId,
        });
      }
    }

    this.logger.info('User logged out successfully', { tenantId, userId });
  }

  /**
   * Introspect token for API Gateway
   */
  async introspectToken(token: string): Promise<IntrospectResponse> {
    try {
      const payload = await this.jwtService.verifyToken(token);
      
      return {
        active: true,
        sub: payload.sub,
        roles: payload.roles,
        tenantId: payload.tenantId,
        exp: payload.exp,
        scopes: payload.scopes,
      };
    } catch (error) {
      return {
        active: false,
      };
    }
  }

  /**
   * Store refresh token in database
   */
  private async storeRefreshToken(
    userId: string,
    tenantId: string,
    token: string,
  ): Promise<void> {
    // Calculate expiry (7 days from now by default)
    const expiryDays = parseInt(process.env.JWT_REFRESH_EXPIRY?.replace('d', '') || '7');
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + expiryDays);

    const refreshToken = this.refreshTokenRepository.create({
      userId,
      tenantId,
      token,
      expiresAt,
    });

    await this.refreshTokenRepository.save(refreshToken);
  }
}