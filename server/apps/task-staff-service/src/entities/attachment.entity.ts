import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('attachments')
export class Attachment {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'tenant_id' })
    tenantId: string;

    @Column({ name: 'task_id', nullable: true })
    taskId?: string;

    @Column({ name: 'timesheet_id', nullable: true })
    timesheetId?: string;

    @Column({ length: 255 })
    filename: string;

    @Column({ name: 'original_name', length: 255 })
    originalName: string;

    @Column({ name: 'mime_type', length: 100 })
    mimeType: string;

    @Column({ type: 'bigint' })
    size: number;

    @Column({ name: 'file_path', length: 500 })
    filePath: string;

    @Column({ type: 'text', nullable: true })
    description?: string;

    @Column({ name: 'uploaded_by' })
    uploadedBy: string; // User ID who uploaded the file

    @Column({ type: 'jsonb', nullable: true })
    metadata?: Record<string, any>;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}