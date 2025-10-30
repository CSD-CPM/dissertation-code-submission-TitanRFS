import { Entity, Column, ManyToOne, OneToMany, JoinColumn, Index } from 'typeorm';
import { TenantEntity } from './base.entity';
import { Field } from './field.entity';
import { Crop } from './crop.entity';
import { Variety } from './variety.entity';
import { Operation } from './operation.entity';

export enum CropScheduleStatus {
    PLANNED = 'PLANNED',
    PLANTED = 'PLANTED',
    GROWING = 'GROWING',
    HARVESTED = 'HARVESTED',
    CANCELLED = 'CANCELLED',
}

@Entity('crop_schedules')
@Index(['tenantId'])
@Index(['tenantId', 'fieldId'])
@Index(['tenantId', 'cropId'])
@Index(['tenantId', 'status'])
export class CropSchedule extends TenantEntity {
    @Column('uuid')
    fieldId: string;

    @Column('uuid')
    cropId: string;

    @Column('uuid', { nullable: true })
    varietyId?: string;

    @Column({ type: 'varchar', length: 50 })
    season: string;

    @Column({ type: 'timestamp with time zone' })
    plantingDate: Date;

    @Column({ type: 'timestamp with time zone' })
    expectedHarvestDate: Date;

    @Column({ type: 'timestamp with time zone', nullable: true })
    actualHarvestDate?: Date;

    @Column({
        type: 'enum',
        enum: CropScheduleStatus,
        default: CropScheduleStatus.PLANNED,
    })
    status: CropScheduleStatus;

    @Column({ type: 'varchar', length: 1000, nullable: true })
    notes?: string;

    @Column({ type: 'jsonb', nullable: true })
    metadata?: Record<string, any>;

    // Relationships
    @ManyToOne(() => Field, (field) => field.cropSchedules, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'fieldId' })
    field: Field;

    @ManyToOne(() => Crop, (crop) => crop.cropSchedules, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'cropId' })
    crop: Crop;

    @ManyToOne(() => Variety, (variety) => variety.cropSchedules, { onDelete: 'SET NULL' })
    @JoinColumn({ name: 'varietyId' })
    variety?: Variety;

    @OneToMany(() => Operation, (operation) => operation.schedule, { cascade: true })
    operations: Operation[];
}