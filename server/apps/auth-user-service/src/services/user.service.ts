import { Injectable, ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserStatus } from '../entities/user.entity';
import { Role } from '../entities/role.entity';
import { UserRole } from '../entities/user-role.entity';
import { PasswordService } from './password.service';
import { AuditService } from './audit.service';
import { 
  CreateUserRequest, 
  UpdateUserRequest, 
  UserResponse,
  PaginatedResponse 
} from '../schemas/auth.schemas';
import { PaginationQuerySchema } from '../schemas/common.schemas';
import { ValidationHelper } from '../utils/validation';
import { logger } from '../utils/logger';
import { z } from 'zod';

@Injectable()
export class UserService {
  private readonly logger = logger.child({ service: 'UserService' });

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
    @InjectRepository(UserRole)
    private readonly userRoleRepository: Repository<UserRole>,
    private readonly passwordService: PasswordService,
    private readonly auditService: AuditService,
  ) {}

  /**
   * Create a new user
   */
  async createUser(
    createUserDto: CreateUserRequest,
    tenantId: string,
    createdBy: string,
  ): Promise<UserResponse> {
    this.logger.info('Creating new user', { 
      email: createUserDto.email, 
      tenantId,
      createdBy 
    });

    // Check if user already exists
    const existingUser = await this.userRepository.findOne({
      where: { email: createUserDto.email, tenantId },
    });

    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    // Validate password strength
    const passwordValidation = this.passwordService.validatePasswordStrength(createUserDto.password);
    if (!passwordValidation.isValid) {
      throw new BadRequestException({
        code: 'WEAK_PASSWORD',
        message: 'Password does not meet security requirements',
        details: { errors: passwordValidation.errors },
      });
    }

    // Hash password
    const passwordHash = await this.passwordService.hashPassword(createUserDto.password);

    // Create user
    const user = this.userRepository.create({
      ...createUserDto,
      passwordHash,
      tenantId,
      status: UserStatus.ACTIVE,
    });

    const savedUser = await this.userRepository.save(user);

    // Assign roles if provided
    if (createUserDto.roleIds && createUserDto.roleIds.length > 0 && createdBy) {
      await this.assignRolesToUser(savedUser.id, createUserDto.roleIds, tenantId, createdBy);
    }

    // Log audit event (only if createdBy is provided)
    if (createdBy) {
      await this.auditService.logEvent({
        actorId: createdBy,
        tenantId,
        action: 'USER_CREATED',
        entityType: 'User',
        entityId: savedUser.id,
        newValues: {
          email: savedUser.email,
          firstName: savedUser.firstName,
          lastName: savedUser.lastName,
          status: savedUser.status,
        },
      });
    }

    this.logger.info('User created successfully', { 
      userId: savedUser.id, 
      email: savedUser.email,
      tenantId 
    });

    return this.mapUserToResponse(savedUser);
  }

  /**
   * Find user by email and tenant
   */
  async findByEmail(email: string, tenantId: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { email, tenantId },
      relations: ['userRoles', 'userRoles.role'],
    });
  }

  /**
   * Find user by ID
   */
  async findById(id: string, tenantId: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { id, tenantId },
      relations: ['userRoles', 'userRoles.role'],
    });
  }

  /**
   * Get paginated list of users
   */
  async findUsers(
    query: z.infer<typeof PaginationQuerySchema>,
    tenantId: string,
    filters?: { role?: string; status?: UserStatus },
  ): Promise<PaginatedResponse<UserResponse>> {
    const { limit, offset } = ValidationHelper.validateQuery(PaginationQuerySchema, query);

    const queryBuilder = this.userRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.userRoles', 'userRole')
      .leftJoinAndSelect('userRole.role', 'role')
      .where('user.tenantId = :tenantId', { tenantId });

    // Apply filters
    if (filters?.status) {
      queryBuilder.andWhere('user.status = :status', { status: filters.status });
    }

    if (filters?.role) {
      queryBuilder.andWhere('role.name = :roleName', { roleName: filters.role });
    }

    // Get total count
    const total = await queryBuilder.getCount();

    // Get paginated results
    const users = await queryBuilder
      .orderBy('user.createdAt', 'DESC')
      .skip(offset)
      .take(limit)
      .getMany();

    const data = users.map(user => this.mapUserToResponse(user));

    return {
      data,
      total,
      limit,
      offset,
      hasMore: offset + limit < total,
    };
  }

  /**
   * Update user
   */
  async updateUser(
    id: string,
    updateUserDto: UpdateUserRequest,
    tenantId: string,
    updatedBy: string,
  ): Promise<UserResponse> {
    const user = await this.findById(id, tenantId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const oldValues = {
      firstName: user.firstName,
      lastName: user.lastName,
      locale: user.locale,
      status: user.status,
    };

    // Update user fields
    Object.assign(user, updateUserDto);
    const updatedUser = await this.userRepository.save(user);

    // Log audit event
    await this.auditService.logEvent({
      actorId: updatedBy,
      tenantId,
      action: 'USER_UPDATED',
      entityType: 'User',
      entityId: user.id,
      oldValues,
      newValues: updateUserDto,
    });

    this.logger.info('User updated successfully', { 
      userId: user.id, 
      tenantId,
      updatedBy 
    });

    return this.mapUserToResponse(updatedUser);
  }

  /**
   * Soft delete user
   */
  async deleteUser(id: string, tenantId: string, deletedBy: string): Promise<void> {
    const user = await this.findById(id, tenantId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    user.status = UserStatus.INACTIVE;
    await this.userRepository.save(user);

    // Log audit event
    await this.auditService.logEvent({
      actorId: deletedBy,
      tenantId,
      action: 'USER_DELETED',
      entityType: 'User',
      entityId: user.id,
      oldValues: { status: UserStatus.ACTIVE },
      newValues: { status: UserStatus.INACTIVE },
    });

    this.logger.info('User deleted successfully', { 
      userId: user.id, 
      tenantId,
      deletedBy 
    });
  }

  /**
   * Assign roles to user
   */
  async assignRolesToUser(
    userId: string,
    roleIds: string[],
    tenantId: string,
    assignedBy: string,
  ): Promise<void> {
    // Verify user exists
    const user = await this.findById(userId, tenantId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Verify roles exist
    const roles = await this.roleRepository.find({
      where: roleIds.map(id => ({ id, tenantId })),
    });

    if (roles.length !== roleIds.length) {
      throw new BadRequestException('One or more roles not found');
    }

    // Remove existing roles
    await this.userRoleRepository.delete({ userId });

    // Assign new roles
    const userRoles = roleIds.map(roleId => 
      this.userRoleRepository.create({
        userId,
        roleId,
        assignedBy,
      })
    );

    await this.userRoleRepository.save(userRoles);

    // Log audit event
    await this.auditService.logEvent({
      actorId: assignedBy,
      tenantId,
      action: 'USER_ROLES_ASSIGNED',
      entityType: 'User',
      entityId: userId,
      newValues: { roleIds },
    });

    this.logger.info('Roles assigned to user', { 
      userId, 
      roleIds, 
      tenantId,
      assignedBy 
    });
  }

  /**
   * Get user roles
   */
  async getUserRoles(userId: string, tenantId: string): Promise<string[]> {
    const user = await this.userRepository.findOne({
      where: { id: userId, tenantId },
      relations: ['userRoles', 'userRoles.role'],
    });

    if (!user) {
      return [];
    }

    return user.userRoles.map(ur => ur.role.name);
  }

  /**
   * Handle failed login attempt
   */
  async handleFailedLogin(userId: string, tenantId: string): Promise<void> {
    const user = await this.findById(userId, tenantId);
    if (!user) return;

    user.failedLoginAttempts += 1;

    const maxAttempts = parseInt(process.env.MAX_LOGIN_ATTEMPTS || '5');
    const lockoutDuration = parseInt(process.env.LOCKOUT_DURATION || '30'); // minutes

    if (user.failedLoginAttempts >= maxAttempts) {
      user.status = UserStatus.LOCKED;
      user.lockedUntil = new Date(Date.now() + lockoutDuration * 60 * 1000);
      
      this.logger.warn('User account locked due to failed login attempts', {
        userId,
        tenantId,
        failedAttempts: user.failedLoginAttempts,
      });
    }

    await this.userRepository.save(user);
  }

  /**
   * Handle successful login
   */
  async handleSuccessfulLogin(userId: string, tenantId: string): Promise<void> {
    const user = await this.findById(userId, tenantId);
    if (!user) return;

    user.failedLoginAttempts = 0;
    user.lastLoginAt = new Date();
    user.lockedUntil = null;

    if (user.status === UserStatus.LOCKED) {
      user.status = UserStatus.ACTIVE;
    }

    await this.userRepository.save(user);
  }

  /**
   * Map User entity to UserResponse
   */
  private mapUserToResponse(user: User): UserResponse {
    return {
      id: user.id,
      tenantId: user.tenantId,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      status: user.status,
      locale: user.locale,
      lastLoginAt: user.lastLoginAt,
      failedLoginAttempts: user.failedLoginAttempts,
      lockedUntil: user.lockedUntil,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}