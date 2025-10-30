import { Entity, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { TenantEntity } from './base.entity';
import { User } from './user.entity';

@Entity('audit_logs')
@Index(['tenantId', 'actorId'])
@Index(['tenantId', 'entityType', 'entityId'])
@Index(['tenantId', 'action'])
@Index(['createdAt'])
export class AuditLog extends TenantEntity {
  @Column('uuid')
  actorId: string;

  @Column({ type: 'varchar', length: 100 })
  action: string;

  @Column({ type: 'varchar', length: 50 })
  entityType: string;

  @Column({ type: 'uuid', nullable: true })
  entityId?: string;

  @Column({ type: 'jsonb', nullable: true })
  oldValues?: Record<string, any>;

  @Column({ type: 'jsonb', nullable: true })
  newValues?: Record<string, any>;

  @Column({ type: 'varchar', length: 45, nullable: true })
  ipAddress?: string;

  @Column({ type: 'text', nullable: true })
  userAgent?: string;

  // Relationships
  @ManyToOne(() => User, (user) => user.auditLogs)
  @JoinColumn({ name: 'actorId' })
  actor: User;
}