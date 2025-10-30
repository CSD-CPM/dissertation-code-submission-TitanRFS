import { Entity, Column, OneToMany, Index } from 'typeorm';
import { TenantEntity } from './base.entity';
import { CropSchedule } from './crop-schedule.entity';

@Entity('fields')
@Index(['tenantId'])
@Index(['tenantId', 'name'])
export class Field extends TenantEntity {
  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({
    type: 'geometry',
    spatialFeatureType: 'Polygon',
    srid: 4326,
  })
  geom: string; // PostGIS geometry stored as GeoJSON string

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  areaHa: number;

  @Column({ type: 'varchar', length: 50, nullable: true })
  soilType?: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata?: Record<string, any>;

  // Relationships
  @OneToMany(() => CropSchedule, (schedule) => schedule.field, { cascade: true })
  cropSchedules: CropSchedule[];
}