import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    OneToMany,
    Index,
} from 'typeorm';
import { MaintenanceRecord } from './maintenance-record.entity';

export enum EquipmentStatus {
    ACTIVE = 'active',
    MAINTENANCE = 'maintenance',
    RETIRED = 'retired',
    OUT_OF_SERVICE = 'out_of_service',
}

export enum EquipmentType {
    TRACTOR = 'tractor',
    HARVESTER = 'harvester',
    PLANTER = 'planter',
    SPRAYER = 'sprayer',
    CULTIVATOR = 'cultivator',
    MOWER = 'mower',
    TRAILER = 'trailer',
    IMPLEMENT = 'implement',
    TOOL = 'tool',
    OTHER = 'other',
}

@Entity('equipment')
@Index(['type'])
@Index(['status'])
@Index(['manufacturer'])
@Index(['serialNumber'], { unique: true, where: 'serial_number IS NOT NULL' })
export class Equipment {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ length: 200 })
    name: string;

    @Column({
        type: 'enum',
        enum: EquipmentType,
    })
    type: EquipmentType;

    @Column({ length: 100 })
    model: string;

    @Column({ length: 100 })
    manufacturer: string;

    @Column({ name: 'serial_number', length: 100, nullable: true, unique: true })
    serialNumber?: string;

    @Column('int', { nullable: true })
    year?: number;

    @Column({
        type: 'enum',
        enum: EquipmentStatus,
        default: EquipmentStatus.ACTIVE,
    })
    status: EquipmentStatus;

    @Column('date', { nullable: true })
    purchaseDate?: Date;

    @Column('decimal', { precision: 12, scale: 2, nullable: true })
    purchasePrice?: number;

    @Column('decimal', { precision: 12, scale: 2, nullable: true })
    currentValue?: number;

    @Column({ length: 200, nullable: true })
    location?: string;

    @Column('text', { nullable: true })
    description?: string;

    @Column('jsonb', { default: {} })
    specifications: Record<string, any>;

    @Column('decimal', { precision: 10, scale: 2, default: 0 })
    operatingHours: number;

    @Column({ length: 50, nullable: true })
    fuelType?: string;

    @Column({ length: 100, nullable: true })
    capacity?: string;

    @Column('date', { nullable: true })
    warrantyExpiry?: Date;

    @Column('date', { nullable: true })
    insuranceExpiry?: Date;

    @Column('date', { nullable: true })
    lastServiceDate?: Date;

    @Column('date', { nullable: true })
    nextServiceDue?: Date;

    @Column('int', { nullable: true })
    serviceIntervalHours?: number;

    @Column('text', { nullable: true })
    notes?: string;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;

    @OneToMany(() => MaintenanceRecord, (record) => record.equipment)
    maintenanceRecords: MaintenanceRecord[];

    get isServiceDue(): boolean {
        if (!this.nextServiceDue) return false;
        return new Date() >= this.nextServiceDue;
    }

    get isWarrantyValid(): boolean {
        if (!this.warrantyExpiry) return false;
        return new Date() <= this.warrantyExpiry;
    }

    get isInsuranceValid(): boolean {
        if (!this.insuranceExpiry) return false;
        return new Date() <= this.insuranceExpiry;
    }

    get age(): number {
        if (!this.year) return 0;
        return new Date().getFullYear() - this.year;
    }

    get depreciation(): number {
        if (!this.purchasePrice || !this.currentValue) return 0;
        return this.purchasePrice - this.currentValue;
    }
}