import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from '../entities/audit-log.entity';
import { logger } from '../utils/logger';

export interface AuditEventData {
  actorId: string;
  tenantId: string;
  action: string;
  entityType: string;
  entityId?: string;
  oldValues?: Record<string, any>;
  newValues?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
}

@Injectable()
export class AuditService {
  private readonly logger = logger.child({ service: 'AuditService' });

  constructor(
    @InjectRepository(AuditLog)
    private readonly auditLogRepository: Repository<AuditLog>,
  ) {}

  /**
   * Log an audit event
   */
  async logEvent(eventData: AuditEventData): Promise<void> {
    try {
      const auditLog = this.auditLogRepository.create(eventData);
      await this.auditLogRepository.save(auditLog);

      this.logger.debug('Audit event logged', {
        action: eventData.action,
        entityType: eventData.entityType,
        entityId: eventData.entityId,
        actorId: eventData.actorId,
        tenantId: eventData.tenantId,
      });
    } catch (error) {
      this.logger.error('Failed to log audit event', error, {
        action: eventData.action,
        entityType: eventData.entityType,
        actorId: eventData.actorId,
        tenantId: eventData.tenantId,
      });
      // Don't throw error to avoid breaking the main operation
    }
  }

  /**
   * Get audit logs with pagination and filtering
   */
  async getAuditLogs(
    tenantId: string,
    filters: {
      actorId?: string;
      action?: string;
      entityType?: string;
      entityId?: string;
      from?: Date;
      to?: Date;
    },
    pagination: { limit: number; offset: number },
  ): Promise<{ data: AuditLog[]; total: number }> {
    const queryBuilder = this.auditLogRepository
      .createQueryBuilder('audit')
      .leftJoinAndSelect('audit.actor', 'actor')
      .where('audit.tenantId = :tenantId', { tenantId });

    // Apply filters
    if (filters.actorId) {
      queryBuilder.andWhere('audit.actorId = :actorId', { actorId: filters.actorId });
    }

    if (filters.action) {
      queryBuilder.andWhere('audit.action = :action', { action: filters.action });
    }

    if (filters.entityType) {
      queryBuilder.andWhere('audit.entityType = :entityType', { entityType: filters.entityType });
    }

    if (filters.entityId) {
      queryBuilder.andWhere('audit.entityId = :entityId', { entityId: filters.entityId });
    }

    if (filters.from) {
      queryBuilder.andWhere('audit.createdAt >= :from', { from: filters.from });
    }

    if (filters.to) {
      queryBuilder.andWhere('audit.createdAt <= :to', { to: filters.to });
    }

    // Get total count
    const total = await queryBuilder.getCount();

    // Get paginated results
    const data = await queryBuilder
      .orderBy('audit.createdAt', 'DESC')
      .skip(pagination.offset)
      .take(pagination.limit)
      .getMany();

    return { data, total };
  }
}