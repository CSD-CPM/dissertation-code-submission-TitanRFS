import { Entity, Column, ManyToOne, OneToMany, JoinColumn, Index } from 'typeorm';
import { TenantEntity } from './base.entity';
import { CropSchedule } from './crop-schedule.entity';
import { Attachment } from './attachment.entity';

export enum OperationType {
    PLANTING = 'PLANTING',
    IRRIGATION = 'IRRIGATION',
    FERTILIZATION = 'FERTILIZATION',
    PESTICIDE = 'PESTICIDE',
    HARVEST = 'HARVEST',
    OTHER = 'OTHER',
}

@Entity('operations')
@Index(['tenantId'])
@Index(['tenantId', 'scheduleId'])
@Index(['tenantId', 'type'])
@Index(['tenantId', 'date'])
export class Operation extends TenantEntity {
    @Column('uuid')
    scheduleId: string;

    @Column({
        type: 'enum',
        enum: OperationType,
    })
    type: OperationType;

    @Column({ type: 'timestamp with time zone' })
    date: Date;

    @Column({ type: 'varchar', length: 1000, nullable: true })
    notes?: string;

    @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
    cost?: number;

    @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
    duration?: number; // in hours

    @Column({ type: 'varchar', length: 100, nullable: true })
    weather?: string;

    @Column({ type: 'jsonb', nullable: true })
    metadata?: Record<string, any>;

    // Relationships
    @ManyToOne(() => CropSchedule, (schedule) => schedule.operations, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'scheduleId' })
    schedule: CropSchedule;

    @OneToMany(() => Attachment, (attachment) => attachment.operation, { cascade: true })
    attachments: Attachment[];
}