import { z } from 'zod';
import { TenantEntitySchema } from './common.schemas';

// Enum schemas
export const StaffStatusSchema = z.enum(['ACTIVE', 'INACTIVE', 'ON_LEAVE']);
export const TaskPrioritySchema = z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']);
export const TaskStatusSchema = z.enum(['OPEN', 'IN_PROGRESS', 'BLOCKED', 'DONE', 'CANCELLED']);
export const AssignmentStatusSchema = z.enum(['ASSIGNED', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED', 'DECLINED']);
export const ShiftStatusSchema = z.enum(['SCHEDULED', 'STARTED', 'BREAK', 'COMPLETED', 'CANCELLED']);
export const TimesheetStatusSchema = z.enum(['DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED']);

// Entity schemas
export const StaffSchema = TenantEntitySchema.extend({
    employeeId: z.string().min(1).max(50),
    firstName: z.string().min(1).max(100),
    lastName: z.string().min(1).max(100),
    email: z.string().email(),
    phone: z.string().max(20).optional(),
    position: z.string().max(100).optional(),
    department: z.string().max(100).optional(),
    status: StaffStatusSchema.default('ACTIVE'),
    hireDate: z.coerce.date().optional(),
    hourlyRate: z.number().positive().optional(),
    isActive: z.boolean().default(true),
    metadata: z.record(z.any()).optional(),
});

export const TaskSchema = TenantEntitySchema.extend({
    title: z.string().min(1).max(200),
    description: z.string().optional(),
    fieldId: z.string().uuid().optional(),
    scheduleId: z.string().uuid().optional(),
    priority: TaskPrioritySchema.default('MEDIUM'),
    status: TaskStatusSchema.default('OPEN'),
    dueDate: z.coerce.date().optional(),
    startDate: z.coerce.date().optional(),
    completedDate: z.coerce.date().optional(),
    estimatedHours: z.number().positive().optional(),
    actualHours: z.number().positive().optional(),
    createdBy: z.string().uuid(),
    assignedBy: z.string().uuid().optional(),
    metadata: z.record(z.any()).optional(),
});

export const TaskAssignmentSchema = TenantEntitySchema.extend({
    taskId: z.string().uuid(),
    staffId: z.string().uuid(),
    status: AssignmentStatusSchema.default('ASSIGNED'),
    assignedAt: z.coerce.date(),
    assignedBy: z.string().uuid(),
    acceptedAt: z.coerce.date().optional(),
    completedAt: z.coerce.date().optional(),
    notes: z.string().optional(),
    metadata: z.record(z.any()).optional(),
});

export const ShiftSchema = TenantEntitySchema.extend({
    staffId: z.string().uuid(),
    startTime: z.coerce.date(),
    endTime: z.coerce.date(),
    actualStartTime: z.coerce.date().optional(),
    actualEndTime: z.coerce.date().optional(),
    status: ShiftStatusSchema.default('SCHEDULED'),
    breakDuration: z.number().int().min(0).default(0),
    totalHours: z.number().positive().optional(),
    notes: z.string().optional(),
    createdBy: z.string().uuid(),
    metadata: z.record(z.any()).optional(),
});

export const TimesheetSchema = TenantEntitySchema.extend({
    staffId: z.string().uuid(),
    taskId: z.string().uuid().optional(),
    shiftId: z.string().uuid().optional(),
    date: z.coerce.date(),
    startTime: z.coerce.date(),
    endTime: z.coerce.date(),
    breakDuration: z.number().int().min(0).default(0),
    totalHours: z.number().positive(),
    status: TimesheetStatusSchema.default('DRAFT'),
    description: z.string().optional(),
    notes: z.string().optional(),
    approvedBy: z.string().uuid().optional(),
    approvedAt: z.coerce.date().optional(),
    submittedAt: z.coerce.date().optional(),
    metadata: z.record(z.any()).optional(),
});

// Request DTOs
export const CreateStaffRequestSchema = z.object({
    employeeId: z.string().min(1).max(50),
    firstName: z.string().min(1).max(100),
    lastName: z.string().min(1).max(100),
    email: z.string().email(),
    phone: z.string().max(20).optional(),
    position: z.string().max(100).optional(),
    department: z.string().max(100).optional(),
    hireDate: z.coerce.date().optional(),
    hourlyRate: z.number().positive().optional(),
    metadata: z.record(z.any()).optional(),
});

export const UpdateStaffRequestSchema = z.object({
    firstName: z.string().min(1).max(100).optional(),
    lastName: z.string().min(1).max(100).optional(),
    email: z.string().email().optional(),
    phone: z.string().max(20).optional(),
    position: z.string().max(100).optional(),
    department: z.string().max(100).optional(),
    status: StaffStatusSchema.optional(),
    hireDate: z.coerce.date().optional(),
    hourlyRate: z.number().positive().optional(),
    isActive: z.boolean().optional(),
    metadata: z.record(z.any()).optional(),
});

export const CreateTaskRequestSchema = z.object({
    title: z.string().min(1).max(200),
    description: z.string().optional(),
    fieldId: z.string().uuid().optional(),
    scheduleId: z.string().uuid().optional(),
    priority: TaskPrioritySchema.default('MEDIUM'),
    dueDate: z.coerce.date().optional(),
    estimatedHours: z.number().positive().optional(),
    metadata: z.record(z.any()).optional(),
});

export const UpdateTaskRequestSchema = z.object({
    title: z.string().min(1).max(200).optional(),
    description: z.string().optional(),
    fieldId: z.string().uuid().optional(),
    scheduleId: z.string().uuid().optional(),
    priority: TaskPrioritySchema.optional(),
    status: TaskStatusSchema.optional(),
    dueDate: z.coerce.date().optional(),
    startDate: z.coerce.date().optional(),
    completedDate: z.coerce.date().optional(),
    estimatedHours: z.number().positive().optional(),
    actualHours: z.number().positive().optional(),
    metadata: z.record(z.any()).optional(),
});

export const AssignTaskRequestSchema = z.object({
    staffIds: z.array(z.string().uuid()).min(1),
    notes: z.string().optional(),
});

export const CreateShiftRequestSchema = z.object({
    staffId: z.string().uuid(),
    startTime: z.coerce.date(),
    endTime: z.coerce.date(),
    notes: z.string().optional(),
    metadata: z.record(z.any()).optional(),
}).refine(
    (data) => data.startTime < data.endTime,
    {
        message: 'Start time must be before end time',
        path: ['endTime'],
    }
);

export const UpdateShiftRequestSchema = z.object({
    startTime: z.coerce.date().optional(),
    endTime: z.coerce.date().optional(),
    actualStartTime: z.coerce.date().optional(),
    actualEndTime: z.coerce.date().optional(),
    status: ShiftStatusSchema.optional(),
    breakDuration: z.number().int().min(0).optional(),
    notes: z.string().optional(),
    metadata: z.record(z.any()).optional(),
});

export const CreateTimesheetRequestSchema = z.object({
    staffId: z.string().uuid(),
    taskId: z.string().uuid().optional(),
    shiftId: z.string().uuid().optional(),
    date: z.coerce.date(),
    startTime: z.coerce.date(),
    endTime: z.coerce.date(),
    breakDuration: z.number().int().min(0).default(0),
    description: z.string().optional(),
    notes: z.string().optional(),
    metadata: z.record(z.any()).optional(),
}).refine(
    (data) => data.startTime < data.endTime,
    {
        message: 'Start time must be before end time',
        path: ['endTime'],
    }
);

export const UpdateTimesheetRequestSchema = z.object({
    startTime: z.coerce.date().optional(),
    endTime: z.coerce.date().optional(),
    breakDuration: z.number().int().min(0).optional(),
    description: z.string().optional(),
    notes: z.string().optional(),
    status: TimesheetStatusSchema.optional(),
    metadata: z.record(z.any()).optional(),
});

// Query schemas
export const StaffQuerySchema = z.object({
    status: StaffStatusSchema.optional(),
    department: z.string().optional(),
    position: z.string().optional(),
    isActive: z.coerce.boolean().optional(),
});

export const TaskQuerySchema = z.object({
    status: TaskStatusSchema.optional(),
    priority: TaskPrioritySchema.optional(),
    fieldId: z.string().uuid().optional(),
    assignedTo: z.string().uuid().optional(),
    createdBy: z.string().uuid().optional(),
    dueBefore: z.coerce.date().optional(),
    dueAfter: z.coerce.date().optional(),
});

export const TimesheetQuerySchema = z.object({
    staffId: z.string().uuid().optional(),
    taskId: z.string().uuid().optional(),
    status: TimesheetStatusSchema.optional(),
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
});

// Type exports
export type Staff = z.infer<typeof StaffSchema>;
export type Task = z.infer<typeof TaskSchema>;
export type TaskAssignment = z.infer<typeof TaskAssignmentSchema>;
export type Shift = z.infer<typeof ShiftSchema>;
export type Timesheet = z.infer<typeof TimesheetSchema>;

export type CreateStaffRequest = z.infer<typeof CreateStaffRequestSchema>;
export type UpdateStaffRequest = z.infer<typeof UpdateStaffRequestSchema>;
export type CreateTaskRequest = z.infer<typeof CreateTaskRequestSchema>;
export type UpdateTaskRequest = z.infer<typeof UpdateTaskRequestSchema>;
export type AssignTaskRequest = z.infer<typeof AssignTaskRequestSchema>;
export type CreateShiftRequest = z.infer<typeof CreateShiftRequestSchema>;
export type UpdateShiftRequest = z.infer<typeof UpdateShiftRequestSchema>;
export type CreateTimesheetRequest = z.infer<typeof CreateTimesheetRequestSchema>;
export type UpdateTimesheetRequest = z.infer<typeof UpdateTimesheetRequestSchema>;

export type StaffQuery = z.infer<typeof StaffQuerySchema>;
export type TaskQuery = z.infer<typeof TaskQuerySchema>;
export type TimesheetQuery = z.infer<typeof TimesheetQuerySchema>;

export type PaginatedResponse<T> = {
    data: T[];
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
};