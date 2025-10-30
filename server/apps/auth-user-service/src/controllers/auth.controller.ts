import { 
  Controller, 
  Post, 
  Body, 
  Headers, 
  Ip,
  HttpCode,
  HttpStatus 
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader } from '@nestjs/swagger';
import { AuthService } from '../services/auth.service';
import { ValidationHelper } from '../utils/validation';
import {
  RegisterRequestSchema,
  LoginRequestSchema,
  RefreshTokenRequestSchema,
  IntrospectRequestSchema,
  RegisterRequest,
  LoginRequest,
  RefreshTokenRequest,
  IntrospectRequest,
  AuthResponse,
  IntrospectResponse,
} from '../schemas/auth.schemas';
import { TokenPair } from '../services/jwt.service';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @ApiOperation({ summary: 'Register a new user' })
  @ApiHeader({ name: 'x-tenant-id', required: false })
  @ApiResponse({ status: 201, description: 'User registered successfully' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 409, description: 'User already exists' })
  async register(
    @Body() body: unknown,
    @Headers('x-tenant-id') tenantId?: string,
    @Headers('user-agent') userAgent?: string,
    @Ip() ipAddress?: string,
  ): Promise<AuthResponse> {
    const registerDto = ValidationHelper.validateBody(RegisterRequestSchema, body);
    
    // Use default tenant UUID for development if not provided
    const effectiveTenantId = tenantId || '00000000-0000-0000-0000-000000000001';
    
    return this.authService.register(
      registerDto,
      effectiveTenantId,
      ipAddress,
      userAgent,
    );
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Authenticate user' })
  @ApiHeader({ name: 'x-tenant-id', required: false })
  @ApiResponse({ status: 200, description: 'Login successful' })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  async login(
    @Body() body: unknown,
    @Headers('x-tenant-id') tenantId?: string,
    @Headers('user-agent') userAgent?: string,
    @Ip() ipAddress?: string,
  ): Promise<AuthResponse> {
    const loginDto = ValidationHelper.validateBody(LoginRequestSchema, body);
    
    // Use default tenant for development if not provided
    const effectiveTenantId = tenantId || '00000000-0000-0000-0000-000000000001';
    
    return this.authService.login(
      loginDto,
      effectiveTenantId,
      ipAddress,
      userAgent,
    );
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh access token' })
  @ApiHeader({ name: 'x-tenant-id', required: true })
  @ApiResponse({ status: 200, description: 'Token refreshed successfully' })
  @ApiResponse({ status: 401, description: 'Invalid refresh token' })
  async refresh(
    @Body() body: unknown,
    @Headers('x-tenant-id') tenantId: string,
  ): Promise<TokenPair> {
    const refreshDto = ValidationHelper.validateBody(RefreshTokenRequestSchema, body);
    
    return this.authService.refreshToken(refreshDto, tenantId);
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Logout user' })
  @ApiHeader({ name: 'x-tenant-id', required: true })
  @ApiHeader({ name: 'x-user-id', required: false })
  @ApiResponse({ status: 204, description: 'Logout successful' })
  async logout(
    @Body() body: unknown,
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-user-id') userId?: string,
  ): Promise<void> {
    const logoutDto = ValidationHelper.validateBody(RefreshTokenRequestSchema, body);
    
    return this.authService.logout(logoutDto, tenantId, userId);
  }

  @Post('introspect')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Introspect JWT token (for API Gateway)' })
  @ApiResponse({ status: 200, description: 'Token introspection result' })
  async introspect(
    @Body() body: unknown,
  ): Promise<IntrospectResponse> {
    const introspectDto = ValidationHelper.validateBody(IntrospectRequestSchema, body);
    
    return this.authService.introspectToken(introspectDto.token);
  }
}