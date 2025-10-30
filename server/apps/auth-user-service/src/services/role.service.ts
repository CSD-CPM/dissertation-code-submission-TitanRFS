import { Injectable, ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from '../entities/role.entity';
import { Permission } from '../entities/permission.entity';
import { RolePermission } from '../entities/role-permission.entity';
import { AuditService } from './audit.service';
import { 
  CreateRoleRequest, 
  UpdateRoleRequest,
  AssignPermissionsRequest,
  PaginatedResponse 
} from '../schemas/auth.schemas';
import { PaginationQuerySchema } from '../schemas/common.schemas';
import { ValidationHelper } from '../utils/validation';
import { logger } from '../utils/logger';
import { z } from 'zod';

@Injectable()
export class RoleService {
  private readonly logger = logger.child({ service: 'RoleService' });

  constructor(
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
    @InjectRepository(Permission)
    private readonly permissionRepository: Repository<Permission>,
    @InjectRepository(RolePermission)
    private readonly rolePermissionRepository: Repository<RolePermission>,
    private readonly auditService: AuditService,
  ) {}

  /**
   * Create a new role
   */
  async createRole(
    createRoleDto: CreateRoleRequest,
    tenantId: string,
    createdBy: string,
  ): Promise<Role> {
    this.logger.info('Creating new role', { 
      name: createRoleDto.name, 
      tenantId,
      createdBy 
    });

    // Check if role already exists
    const existingRole = await this.roleRepository.findOne({
      where: { name: createRoleDto.name, tenantId },
    });

    if (existingRole) {
      throw new ConflictException('Role with this name already exists');
    }

    // Create role
    const role = this.roleRepository.create({
      ...createRoleDto,
      tenantId,
    });

    const savedRole = await this.roleRepository.save(role);

    // Assign permissions if provided
    if (createRoleDto.permissionIds && createRoleDto.permissionIds.length > 0) {
      await this.assignPermissionsToRole(
        savedRole.id,
        createRoleDto.permissionIds,
        tenantId,
        createdBy,
      );
    }

    // Log audit event
    await this.auditService.logEvent({
      actorId: createdBy,
      tenantId,
      action: 'ROLE_CREATED',
      entityType: 'Role',
      entityId: savedRole.id,
      newValues: {
        name: savedRole.name,
        description: savedRole.description,
      },
    });

    this.logger.info('Role created successfully', { 
      roleId: savedRole.id, 
      name: savedRole.name,
      tenantId 
    });

    return savedRole;
  }

  /**
   * Find role by ID
   */
  async findById(id: string, tenantId: string): Promise<Role | null> {
    return this.roleRepository.findOne({
      where: { id, tenantId },
      relations: ['rolePermissions', 'rolePermissions.permission'],
    });
  }

  /**
   * Get paginated list of roles
   */
  async findRoles(
    query: z.infer<typeof PaginationQuerySchema>,
    tenantId: string,
  ): Promise<PaginatedResponse<Role>> {
    const { limit, offset } = ValidationHelper.validateQuery(PaginationQuerySchema, query);

    const queryBuilder = this.roleRepository
      .createQueryBuilder('role')
      .leftJoinAndSelect('role.rolePermissions', 'rolePermission')
      .leftJoinAndSelect('rolePermission.permission', 'permission')
      .where('role.tenantId = :tenantId', { tenantId });

    // Get total count
    const total = await queryBuilder.getCount();

    // Get paginated results
    const roles = await queryBuilder
      .orderBy('role.createdAt', 'DESC')
      .skip(offset)
      .take(limit)
      .getMany();

    return {
      data: roles,
      total,
      limit,
      offset,
      hasMore: offset + limit < total,
    };
  }

  /**
   * Update role
   */
  async updateRole(
    id: string,
    updateRoleDto: UpdateRoleRequest,
    tenantId: string,
    updatedBy: string,
  ): Promise<Role> {
    const role = await this.findById(id, tenantId);
    if (!role) {
      throw new NotFoundException('Role not found');
    }

    const oldValues = {
      name: role.name,
      description: role.description,
    };

    // Update role fields
    Object.assign(role, updateRoleDto);
    const updatedRole = await this.roleRepository.save(role);

    // Log audit event
    await this.auditService.logEvent({
      actorId: updatedBy,
      tenantId,
      action: 'ROLE_UPDATED',
      entityType: 'Role',
      entityId: role.id,
      oldValues,
      newValues: updateRoleDto,
    });

    this.logger.info('Role updated successfully', { 
      roleId: role.id, 
      tenantId,
      updatedBy 
    });

    return updatedRole;
  }

  /**
   * Delete role
   */
  async deleteRole(id: string, tenantId: string, deletedBy: string): Promise<void> {
    const role = await this.findById(id, tenantId);
    if (!role) {
      throw new NotFoundException('Role not found');
    }

    // Check if role is assigned to any users
    const userCount = await this.roleRepository
      .createQueryBuilder('role')
      .leftJoin('role.userRoles', 'userRole')
      .where('role.id = :roleId', { roleId: id })
      .andWhere('role.tenantId = :tenantId', { tenantId })
      .getCount();

    if (userCount > 0) {
      throw new BadRequestException('Cannot delete role that is assigned to users');
    }

    await this.roleRepository.remove(role);

    // Log audit event
    await this.auditService.logEvent({
      actorId: deletedBy,
      tenantId,
      action: 'ROLE_DELETED',
      entityType: 'Role',
      entityId: role.id,
      oldValues: {
        name: role.name,
        description: role.description,
      },
    });

    this.logger.info('Role deleted successfully', { 
      roleId: role.id, 
      tenantId,
      deletedBy 
    });
  }

  /**
   * Assign permissions to role
   */
  async assignPermissionsToRole(
    roleId: string,
    permissionIds: string[],
    tenantId: string,
    assignedBy: string,
  ): Promise<void> {
    // Verify role exists
    const role = await this.findById(roleId, tenantId);
    if (!role) {
      throw new NotFoundException('Role not found');
    }

    // Verify permissions exist
    const permissions = await this.permissionRepository.find({
      where: permissionIds.map(id => ({ id })),
    });

    if (permissions.length !== permissionIds.length) {
      throw new BadRequestException('One or more permissions not found');
    }

    // Remove existing permissions
    await this.rolePermissionRepository.delete({ roleId });

    // Assign new permissions
    const rolePermissions = permissionIds.map(permissionId => 
      this.rolePermissionRepository.create({
        roleId,
        permissionId,
        grantedBy: assignedBy,
      })
    );

    await this.rolePermissionRepository.save(rolePermissions);

    // Log audit event
    await this.auditService.logEvent({
      actorId: assignedBy,
      tenantId,
      action: 'ROLE_PERMISSIONS_ASSIGNED',
      entityType: 'Role',
      entityId: roleId,
      newValues: { permissionIds },
    });

    this.logger.info('Permissions assigned to role', { 
      roleId, 
      permissionIds, 
      tenantId,
      assignedBy 
    });
  }

  /**
   * Get role permissions
   */
  async getRolePermissions(roleId: string, tenantId: string): Promise<Permission[]> {
    const role = await this.roleRepository.findOne({
      where: { id: roleId, tenantId },
      relations: ['rolePermissions', 'rolePermissions.permission'],
    });

    if (!role) {
      return [];
    }

    return role.rolePermissions.map(rp => rp.permission);
  }

  /**
   * Get all roles for a tenant
   */
  async getAllRoles(tenantId: string): Promise<Role[]> {
    return this.roleRepository.find({
      where: { tenantId },
      relations: ['rolePermissions', 'rolePermissions.permission'],
      order: { name: 'ASC' },
    });
  }
}