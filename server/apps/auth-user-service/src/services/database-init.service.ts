import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from '../entities/role.entity';
import { Permission } from '../entities/permission.entity';
import { RolePermission } from '../entities/role-permission.entity';
import { PermissionService } from './permission.service';
import { logger } from '../utils/logger';

@Injectable()
export class DatabaseInitService implements OnModuleInit {
  private readonly logger = logger.child({ service: 'DatabaseInitService' });

  constructor(
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
    @InjectRepository(Permission)
    private readonly permissionRepository: Repository<Permission>,
    @InjectRepository(RolePermission)
    private readonly rolePermissionRepository: Repository<RolePermission>,
    private readonly permissionService: PermissionService,
  ) {}

  async onModuleInit() {
    // Start initialization in background - don't block startup
    if (process.env.NODE_ENV === 'development' || process.env.INIT_DEFAULT_DATA === 'true') {
      this.initializeDefaultDataAsync();
    }
  }

  /**
   * Initialize default data in background without blocking startup
   */
  private async initializeDefaultDataAsync(): Promise<void> {
    try {
      // Add delay to ensure database connections are ready
      setTimeout(async () => {
        try {
          await this.initializeDefaultData();
        } catch (error) {
          this.logger.error('Background database initialization failed', error);
          // Service continues running even if initialization fails
        }
      }, 2000); // 2 second delay
    } catch (error) {
      this.logger.error('Failed to schedule database initialization', error);
    }
  }

  /**
   * Initialize default permissions and roles
   */
  async initializeDefaultData(): Promise<void> {
    this.logger.info('Initializing default database data');

    try {
      // Initialize default permissions
      await this.permissionService.initializeDefaultPermissions();

      // Initialize default roles
      await this.initializeDefaultRoles();

      this.logger.info('Default database data initialized successfully');
    } catch (error) {
      this.logger.error('Failed to initialize default database data', error);
    }
  }

  /**
   * Initialize default roles with appropriate permissions
   */
  private async initializeDefaultRoles(): Promise<void> {
    const defaultRoles = [
      {
        name: 'ADMIN',
        description: 'Full system administrator with all permissions',
        permissions: ['*:*'], // Admin gets all permissions
      },
      {
        name: 'MANAGER',
        description: 'Farm manager with broad operational permissions',
        permissions: [
          'users:read', 'users:create', 'users:update',
          'roles:read', 'roles:assign',
          'fields:*', 'crops:*', 'tasks:*', 'staff:*',
          'equipment:*', 'inventory:*', 'financial:read',
          'notifications:read', 'notifications:send',
          'weather:read', 'audit:read',
        ],
      },
      {
        name: 'AGRONOMIST',
        description: 'Agricultural specialist focused on crops and fields',
        permissions: [
          'users:read:self', 'users:update:self',
          'fields:read', 'fields:create', 'fields:update',
          'crops:*', 'tasks:read', 'tasks:create', 'tasks:update',
          'weather:read', 'notifications:read',
        ],
      },
      {
        name: 'WORKER',
        description: 'Field worker with task execution permissions',
        permissions: [
          'users:read:self', 'users:update:self',
          'tasks:read', 'tasks:update',
          'fields:read', 'crops:read',
          'equipment:read', 'weather:read',
          'notifications:read',
        ],
      },
      {
        name: 'ACCOUNTANT',
        description: 'Financial specialist with accounting permissions',
        permissions: [
          'users:read:self', 'users:update:self',
          'financial:*', 'inventory:read',
          'equipment:read', 'audit:read',
          'notifications:read',
        ],
      },
      {
        name: 'VIEWER',
        description: 'Read-only access to most system information',
        permissions: [
          'users:read:self', 'users:update:self',
          'fields:read', 'crops:read', 'tasks:read',
          'staff:read', 'equipment:read', 'inventory:read',
          'financial:read', 'weather:read', 'notifications:read',
        ],
      },
    ];

    for (const roleData of defaultRoles) {
      // Check if role already exists (global roles, system tenant)
      const existingRole = await this.roleRepository.findOne({
        where: { name: roleData.name, tenantId: '00000000-0000-0000-0000-000000000000' },
      });

      if (!existingRole) {
        // Create role
        const role = this.roleRepository.create({
          name: roleData.name,
          description: roleData.description,
          tenantId: '00000000-0000-0000-0000-000000000000', // System-wide roles UUID
        });

        const savedRole = await this.roleRepository.save(role);

        // Assign permissions
        await this.assignPermissionsToRole(savedRole.id, roleData.permissions);

        this.logger.debug('Created default role', {
          name: roleData.name,
          permissionCount: roleData.permissions.length,
        });
      }
    }

    this.logger.info('Default roles initialized');
  }

  /**
   * Assign permissions to a role
   */
  private async assignPermissionsToRole(roleId: string, permissionPatterns: string[]): Promise<void> {
    const allPermissions = await this.permissionService.getAllPermissions();
    const permissionsToAssign: Permission[] = [];

    for (const pattern of permissionPatterns) {
      if (pattern === '*:*') {
        // Admin gets all permissions
        permissionsToAssign.push(...allPermissions);
        break;
      } else if (pattern.endsWith(':*')) {
        // Resource-level wildcard (e.g., 'fields:*')
        const resource = pattern.split(':')[0];
        const resourcePermissions = allPermissions.filter(p => p.resource === resource);
        permissionsToAssign.push(...resourcePermissions);
      } else {
        // Specific permission (e.g., 'users:read')
        const [resource, action] = pattern.split(':');
        const permission = allPermissions.find(p => p.resource === resource && p.action === action);
        if (permission) {
          permissionsToAssign.push(permission);
        }
      }
    }

    // Remove duplicates
    const uniquePermissions = Array.from(
      new Map(permissionsToAssign.map(p => [p.id, p])).values()
    );

    // Create role-permission relationships
    const rolePermissions = uniquePermissions.map(permission =>
      this.rolePermissionRepository.create({
        roleId,
        permissionId: permission.id,
        grantedBy: 'system',
      })
    );

    await this.rolePermissionRepository.save(rolePermissions);
  }
}