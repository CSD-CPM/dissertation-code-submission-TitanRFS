import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    ManyToOne,
    JoinColumn,
    Index,
} from 'typeorm';
import { Equipment } from './equipment.entity';

export enum MaintenanceType {
    PREVENTIVE = 'preventive',
    CORRECTIVE = 'corrective',
    EMERGENCY = 'emergency',
    INSPECTION = 'inspection',
    CALIBRATION = 'calibration',
}

export enum MaintenanceStatus {
    SCHEDULED = 'scheduled',
    IN_PROGRESS = 'in_progress',
    COMPLETED = 'completed',
    CANCELLED = 'cancelled',
}

@Entity('maintenance_records')
@Index(['type'])
@Index(['status'])
@Index(['scheduledDate'])
@Index(['completedDate'])
export class MaintenanceRecord {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column('uuid')
    equipmentId: string;

    @Column({
        type: 'enum',
        enum: MaintenanceType,
    })
    type: MaintenanceType;

    @Column({
        type: 'enum',
        enum: MaintenanceStatus,
        default: MaintenanceStatus.SCHEDULED,
    })
    status: MaintenanceStatus;

    @Column({ length: 200 })
    title: string;

    @Column('text', { nullable: true })
    description?: string;

    @Column('date')
    scheduledDate: Date;

    @Column('date', { nullable: true })
    completedDate?: Date;

    @Column('decimal', { precision: 10, scale: 2, nullable: true })
    operatingHoursAtService?: number;

    @Column('decimal', { precision: 10, scale: 2, nullable: true })
    cost?: number;

    @Column({ length: 200, nullable: true })
    performedBy?: string;

    @Column({ length: 200, nullable: true })
    serviceProvider?: string;

    @Column('simple-array', { default: '' })
    partsUsed: string[];

    @Column('text', { nullable: true })
    workPerformed?: string;

    @Column('text', { nullable: true })
    notes?: string;

    @Column('date', { nullable: true })
    nextServiceDue?: Date;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;

    @ManyToOne(() => Equipment, (equipment) => equipment.maintenanceRecords, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'equipmentId' })
    equipment: Equipment;

    get isOverdue(): boolean {
        return this.status === MaintenanceStatus.SCHEDULED && new Date() > this.scheduledDate;
    }

    get duration(): number | null {
        if (this.completedDate && this.scheduledDate) {
            return Math.ceil((this.completedDate.getTime() - this.scheduledDate.getTime()) / (1000 * 60 * 60 * 24));
        }
        return null;
    }
}