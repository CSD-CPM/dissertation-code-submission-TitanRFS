import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Staff } from './staff.entity';
import { Task } from './task.entity';
import { Shift } from './shift.entity';

export enum TimesheetStatus {
    DRAFT = 'DRAFT',
    SUBMITTED = 'SUBMITTED',
    APPROVED = 'APPROVED',
    REJECTED = 'REJECTED'
}

@Entity('timesheets')
export class Timesheet {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'tenant_id' })
    tenantId: string;

    @Column({ name: 'staff_id' })
    staffId: string;

    @Column({ name: 'task_id', nullable: true })
    taskId?: string;

    @Column({ name: 'shift_id', nullable: true })
    shiftId?: string;

    @Column({ type: 'date' })
    date: Date;

    @Column({ name: 'start_time', type: 'timestamp' })
    startTime: Date;

    @Column({ name: 'end_time', type: 'timestamp' })
    endTime: Date;

    @Column({ name: 'break_duration', type: 'integer', default: 0 })
    breakDuration: number; // Break duration in minutes

    @Column({ name: 'total_hours', type: 'decimal', precision: 8, scale: 2 })
    totalHours: number;

    @Column({
        type: 'enum',
        enum: TimesheetStatus,
        default: TimesheetStatus.DRAFT
    })
    status: TimesheetStatus;

    @Column({ type: 'text', nullable: true })
    description?: string;

    @Column({ type: 'text', nullable: true })
    notes?: string;

    @Column({ name: 'approved_by', nullable: true })
    approvedBy?: string; // User ID who approved the timesheet

    @Column({ name: 'approved_at', type: 'timestamp', nullable: true })
    approvedAt?: Date;

    @Column({ name: 'submitted_at', type: 'timestamp', nullable: true })
    submittedAt?: Date;

    @Column({ type: 'jsonb', nullable: true })
    metadata?: Record<string, any>;

    @ManyToOne(() => Staff, staff => staff.timesheets)
    @JoinColumn({ name: 'staff_id' })
    staff: Staff;

    @ManyToOne(() => Task, task => task.timesheets, { nullable: true })
    @JoinColumn({ name: 'task_id' })
    task?: Task;

    @ManyToOne(() => Shift, shift => shift.timesheets, { nullable: true })
    @JoinColumn({ name: 'shift_id' })
    shift?: Shift;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}