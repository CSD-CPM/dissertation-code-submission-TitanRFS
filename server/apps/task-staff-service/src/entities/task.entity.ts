import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { TaskAssignment } from './task-assignment.entity';
import { Timesheet } from './timesheet.entity';

export enum TaskPriority {
    LOW = 'LOW',
    MEDIUM = 'MEDIUM',
    HIGH = 'HIGH',
    URGENT = 'URGENT'
}

export enum TaskStatus {
    OPEN = 'OPEN',
    IN_PROGRESS = 'IN_PROGRESS',
    BLOCKED = 'BLOCKED',
    DONE = 'DONE',
    CANCELLED = 'CANCELLED'
}

@Entity('tasks')
export class Task {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'tenant_id' })
    tenantId: string;

    @Column({ length: 200 })
    title: string;

    @Column({ type: 'text', nullable: true })
    description?: string;

    @Column({ name: 'field_id', nullable: true })
    fieldId?: string; // Reference to field from Field & Crop Service

    @Column({ name: 'schedule_id', nullable: true })
    scheduleId?: string; // Reference to crop schedule

    @Column({
        type: 'enum',
        enum: TaskPriority,
        default: TaskPriority.MEDIUM
    })
    priority: TaskPriority;

    @Column({
        type: 'enum',
        enum: TaskStatus,
        default: TaskStatus.OPEN
    })
    status: TaskStatus;

    @Column({ name: 'due_date', type: 'timestamp', nullable: true })
    dueDate?: Date;

    @Column({ name: 'start_date', type: 'timestamp', nullable: true })
    startDate?: Date;

    @Column({ name: 'completed_date', type: 'timestamp', nullable: true })
    completedDate?: Date;

    @Column({ name: 'estimated_hours', type: 'decimal', precision: 8, scale: 2, nullable: true })
    estimatedHours?: number;

    @Column({ name: 'actual_hours', type: 'decimal', precision: 8, scale: 2, nullable: true })
    actualHours?: number;

    @Column({ name: 'created_by' })
    createdBy: string; // User ID who created the task

    @Column({ name: 'assigned_by', nullable: true })
    assignedBy?: string; // User ID who assigned the task

    @Column({ type: 'jsonb', nullable: true })
    metadata?: Record<string, any>;

    @OneToMany(() => TaskAssignment, assignment => assignment.task)
    assignments: TaskAssignment[];

    @OneToMany(() => Timesheet, timesheet => timesheet.task, { nullable: true })
    timesheets: Timesheet[];

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}