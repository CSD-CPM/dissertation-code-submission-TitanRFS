import { Entity, Column, OneToMany, Index } from 'typeorm';
import { TenantEntity } from './base.entity';
import { Variety } from './variety.entity';
import { CropSchedule } from './crop-schedule.entity';

@Entity('crops')
@Index(['tenantId'])
@Index(['tenantId', 'name'])
export class Crop extends TenantEntity {
    @Column({ type: 'varchar', length: 100 })
    name: string;

    @Column({ type: 'varchar', length: 500, nullable: true })
    description?: string;

    @Column({ type: 'varchar', length: 50, nullable: true })
    category?: string;

    @Column({ type: 'jsonb', nullable: true })
    metadata?: Record<string, any>;

    // Relationships
    @OneToMany(() => Variety, (variety) => variety.crop, { cascade: true })
    varieties: Variety[];

    @OneToMany(() => CropSchedule, (schedule) => schedule.crop)
    cropSchedules: CropSchedule[];
}