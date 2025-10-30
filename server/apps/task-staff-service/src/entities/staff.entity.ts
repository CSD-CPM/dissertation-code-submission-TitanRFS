import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { TaskAssignment } from './task-assignment.entity';
import { Timesheet } from './timesheet.entity';
import { Shift } from './shift.entity';

export enum StaffStatus {
    ACTIVE = 'ACTIVE',
    INACTIVE = 'INACTIVE',
    ON_LEAVE = 'ON_LEAVE'
}

@Entity('staff')
export class Staff {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'tenant_id' })
    tenantId: string;

    @Column({ name: 'employee_id', unique: true })
    employeeId: string;

    @Column({ name: 'first_name', length: 100 })
    firstName: string;

    @Column({ name: 'last_name', length: 100 })
    lastName: string;

    @Column({ length: 255, unique: true })
    email: string;

    @Column({ length: 20, nullable: true })
    phone?: string;

    @Column({ length: 100, nullable: true })
    position?: string;

    @Column({ length: 100, nullable: true })
    department?: string;

    @Column({
        type: 'enum',
        enum: StaffStatus,
        default: StaffStatus.ACTIVE
    })
    status: StaffStatus;

    @Column({ name: 'hire_date', type: 'date', nullable: true })
    hireDate?: Date;

    @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
    hourlyRate?: number;

    @Column({ name: 'is_active', default: true })
    isActive: boolean;

    @Column({ type: 'jsonb', nullable: true })
    metadata?: Record<string, any>;

    @OneToMany(() => TaskAssignment, assignment => assignment.staff)
    assignments: TaskAssignment[];

    @OneToMany(() => Timesheet, timesheet => timesheet.staff)
    timesheets: Timesheet[];

    @OneToMany(() => Shift, shift => shift.staff)
    shifts: Shift[];

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;

    // Virtual property for full name
    get fullName(): string {
        return `${this.firstName} ${this.lastName}`;
    }
}