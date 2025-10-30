import { Entity, Column, ManyToOne, OneToMany, JoinColumn, Index } from 'typeorm';
import { BaseEntity } from './base.entity';
import { Crop } from './crop.entity';
import { CropSchedule } from './crop-schedule.entity';

@Entity('varieties')
@Index(['cropId'])
export class Variety extends BaseEntity {
    @Column('uuid')
    cropId: string;

    @Column({ type: 'varchar', length: 100 })
    name: string;

    @Column({ type: 'varchar', length: 500, nullable: true })
    description?: string;

    @Column({ type: 'integer', nullable: true })
    maturityDays?: number;

    @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
    yieldPotential?: number;

    @Column({ type: 'jsonb', nullable: true })
    metadata?: Record<string, any>;

    // Relationships
    @ManyToOne(() => Crop, (crop) => crop.varieties, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'cropId' })
    crop: Crop;

    @OneToMany(() => CropSchedule, (schedule) => schedule.variety)
    cropSchedules: CropSchedule[];
}