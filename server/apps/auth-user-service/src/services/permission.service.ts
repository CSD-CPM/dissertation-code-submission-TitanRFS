import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Permission } from '../entities/permission.entity';
import { logger } from '../utils/logger';

@Injectable()
export class PermissionService {
  private readonly logger = logger.child({ service: 'PermissionService' });

  constructor(
    @InjectRepository(Permission)
    private readonly permissionRepository: Repository<Permission>,
  ) {}

  /**
   * Get all permissions
   */
  async getAllPermissions(): Promise<Permission[]> {
    return this.permissionRepository.find({
      order: { resource: 'ASC', action: 'ASC' },
    });
  }

  /**
   * Get permissions by resource
   */
  async getPermissionsByResource(resource: string): Promise<Permission[]> {
    return this.permissionRepository.find({
      where: { resource },
      order: { action: 'ASC' },
    });
  }

  /**
   * Find permission by ID
   */
  async findById(id: string): Promise<Permission | null> {
    return this.permissionRepository.findOne({
      where: { id },
    });
  }

  /**
   * Initialize default permissions
   * This should be called during application startup or migration
   */
  async initializeDefaultPermissions(): Promise<void> {
    const defaultPermissions = [
      // User management permissions
      { name: 'Read Users', resource: 'users', action: 'read', description: 'View user information' },
      { name: 'Create Users', resource: 'users', action: 'create', description: 'Create new users' },
      { name: 'Update Users', resource: 'users', action: 'update', description: 'Update user information' },
      { name: 'Delete Users', resource: 'users', action: 'delete', description: 'Delete users' },
      { name: 'Read Self', resource: 'users', action: 'read:self', description: 'View own profile' },
      { name: 'Update Self', resource: 'users', action: 'update:self', description: 'Update own profile' },

      // Role management permissions
      { name: 'Read Roles', resource: 'roles', action: 'read', description: 'View roles' },
      { name: 'Create Roles', resource: 'roles', action: 'create', description: 'Create new roles' },
      { name: 'Update Roles', resource: 'roles', action: 'update', description: 'Update roles' },
      { name: 'Delete Roles', resource: 'roles', action: 'delete', description: 'Delete roles' },
      { name: 'Assign Roles', resource: 'roles', action: 'assign', description: 'Assign roles to users' },

      // Permission management permissions
      { name: 'Read Permissions', resource: 'permissions', action: 'read', description: 'View permissions' },
      { name: 'Assign Permissions', resource: 'permissions', action: 'assign', description: 'Assign permissions to roles' },

      // Audit log permissions
      { name: 'Read Audit Logs', resource: 'audit', action: 'read', description: 'View audit logs' },

      // Field management permissions
      { name: 'Read Fields', resource: 'fields', action: 'read', description: 'View field information' },
      { name: 'Create Fields', resource: 'fields', action: 'create', description: 'Create new fields' },
      { name: 'Update Fields', resource: 'fields', action: 'update', description: 'Update field information' },
      { name: 'Delete Fields', resource: 'fields', action: 'delete', description: 'Delete fields' },

      // Crop management permissions
      { name: 'Read Crops', resource: 'crops', action: 'read', description: 'View crop information' },
      { name: 'Create Crops', resource: 'crops', action: 'create', description: 'Create new crops' },
      { name: 'Update Crops', resource: 'crops', action: 'update', description: 'Update crop information' },
      { name: 'Delete Crops', resource: 'crops', action: 'delete', description: 'Delete crops' },

      // Task management permissions
      { name: 'Read Tasks', resource: 'tasks', action: 'read', description: 'View tasks' },
      { name: 'Create Tasks', resource: 'tasks', action: 'create', description: 'Create new tasks' },
      { name: 'Update Tasks', resource: 'tasks', action: 'update', description: 'Update tasks' },
      { name: 'Delete Tasks', resource: 'tasks', action: 'delete', description: 'Delete tasks' },
      { name: 'Assign Tasks', resource: 'tasks', action: 'assign', description: 'Assign tasks to staff' },

      // Staff management permissions
      { name: 'Read Staff', resource: 'staff', action: 'read', description: 'View staff information' },
      { name: 'Create Staff', resource: 'staff', action: 'create', description: 'Create new staff' },
      { name: 'Update Staff', resource: 'staff', action: 'update', description: 'Update staff information' },
      { name: 'Delete Staff', resource: 'staff', action: 'delete', description: 'Delete staff' },

      // Equipment management permissions
      { name: 'Read Equipment', resource: 'equipment', action: 'read', description: 'View equipment information' },
      { name: 'Create Equipment', resource: 'equipment', action: 'create', description: 'Create new equipment' },
      { name: 'Update Equipment', resource: 'equipment', action: 'update', description: 'Update equipment information' },
      { name: 'Delete Equipment', resource: 'equipment', action: 'delete', description: 'Delete equipment' },

      // Inventory management permissions
      { name: 'Read Inventory', resource: 'inventory', action: 'read', description: 'View inventory information' },
      { name: 'Create Inventory', resource: 'inventory', action: 'create', description: 'Create new inventory items' },
      { name: 'Update Inventory', resource: 'inventory', action: 'update', description: 'Update inventory information' },
      { name: 'Delete Inventory', resource: 'inventory', action: 'delete', description: 'Delete inventory items' },

      // Financial management permissions
      { name: 'Read Financial', resource: 'financial', action: 'read', description: 'View financial information' },
      { name: 'Create Financial', resource: 'financial', action: 'create', description: 'Create financial records' },
      { name: 'Update Financial', resource: 'financial', action: 'update', description: 'Update financial records' },
      { name: 'Delete Financial', resource: 'financial', action: 'delete', description: 'Delete financial records' },

      // Notification permissions
      { name: 'Read Notifications', resource: 'notifications', action: 'read', description: 'View notifications' },
      { name: 'Send Notifications', resource: 'notifications', action: 'send', description: 'Send notifications' },

      // Weather permissions
      { name: 'Read Weather', resource: 'weather', action: 'read', description: 'View weather information' },

      // Admin permissions
      { name: 'Admin Access', resource: '*', action: '*', description: 'Full administrative access' },
    ];

    for (const permissionData of defaultPermissions) {
      const existingPermission = await this.permissionRepository.findOne({
        where: { resource: permissionData.resource, action: permissionData.action },
      });

      if (!existingPermission) {
        const permission = this.permissionRepository.create(permissionData);
        await this.permissionRepository.save(permission);
        
        this.logger.debug('Created default permission', {
          name: permissionData.name,
          resource: permissionData.resource,
          action: permissionData.action,
        });
      }
    }

    this.logger.info('Default permissions initialized');
  }
}