import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Task } from './task.entity';
import { Staff } from './staff.entity';

export enum AssignmentStatus {
    ASSIGNED = 'ASSIGNED',
    ACCEPTED = 'ACCEPTED',
    IN_PROGRESS = 'IN_PROGRESS',
    COMPLETED = 'COMPLETED',
    DECLINED = 'DECLINED'
}

@Entity('task_assignments')
export class TaskAssignment {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'tenant_id' })
    tenantId: string;

    @Column({ name: 'task_id' })
    taskId: string;

    @Column({ name: 'staff_id' })
    staffId: string;

    @Column({
        type: 'enum',
        enum: AssignmentStatus,
        default: AssignmentStatus.ASSIGNED
    })
    status: AssignmentStatus;

    @Column({ name: 'assigned_at', type: 'timestamp' })
    assignedAt: Date;

    @Column({ name: 'assigned_by' })
    assignedBy: string; // User ID who made the assignment

    @Column({ name: 'accepted_at', type: 'timestamp', nullable: true })
    acceptedAt?: Date;

    @Column({ name: 'completed_at', type: 'timestamp', nullable: true })
    completedAt?: Date;

    @Column({ type: 'text', nullable: true })
    notes?: string;

    @Column({ type: 'jsonb', nullable: true })
    metadata?: Record<string, any>;

    @ManyToOne(() => Task, task => task.assignments)
    @JoinColumn({ name: 'task_id' })
    task: Task;

    @ManyToOne(() => Staff, staff => staff.assignments)
    @JoinColumn({ name: 'staff_id' })
    staff: Staff;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}