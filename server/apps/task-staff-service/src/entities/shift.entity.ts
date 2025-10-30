import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { Staff } from './staff.entity';
import { Timesheet } from './timesheet.entity';

export enum ShiftStatus {
    SCHEDULED = 'SCHEDULED',
    STARTED = 'STARTED',
    BREAK = 'BREAK',
    COMPLETED = 'COMPLETED',
    CANCELLED = 'CANCELLED'
}

@Entity('shifts')
export class Shift {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'tenant_id' })
    tenantId: string;

    @Column({ name: 'staff_id' })
    staffId: string;

    @Column({ name: 'start_time', type: 'timestamp' })
    startTime: Date;

    @Column({ name: 'end_time', type: 'timestamp' })
    endTime: Date;

    @Column({ name: 'actual_start_time', type: 'timestamp', nullable: true })
    actualStartTime?: Date;

    @Column({ name: 'actual_end_time', type: 'timestamp', nullable: true })
    actualEndTime?: Date;

    @Column({
        type: 'enum',
        enum: ShiftStatus,
        default: ShiftStatus.SCHEDULED
    })
    status: ShiftStatus;

    @Column({ name: 'break_duration', type: 'integer', default: 0 })
    breakDuration: number; // Break duration in minutes

    @Column({ name: 'total_hours', type: 'decimal', precision: 8, scale: 2, nullable: true })
    totalHours?: number;

    @Column({ type: 'text', nullable: true })
    notes?: string;

    @Column({ name: 'created_by' })
    createdBy: string; // User ID who created the shift

    @Column({ type: 'jsonb', nullable: true })
    metadata?: Record<string, any>;

    @ManyToOne(() => Staff, staff => staff.shifts)
    @JoinColumn({ name: 'staff_id' })
    staff: Staff;

    @OneToMany(() => Timesheet, timesheet => timesheet.shift, { nullable: true })
    timesheets: Timesheet[];

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}