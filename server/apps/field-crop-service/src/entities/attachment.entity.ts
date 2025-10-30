import { Entity, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { BaseEntity } from './base.entity';
import { Operation } from './operation.entity';

@Entity('attachments')
@Index(['operationId'])
export class Attachment extends BaseEntity {
    @Column('uuid')
    operationId: string;

    @Column({ type: 'varchar', length: 255 })
    filename: string;

    @Column({ type: 'varchar', length: 100 })
    mimeType: string;

    @Column({ type: 'integer' })
    size: number;

    @Column({ type: 'bytea' })
    data: Buffer;

    @Column({ type: 'jsonb', nullable: true })
    metadata?: Record<string, any>;

    // Relationships
    @ManyToOne(() => Operation, (operation) => operation.attachments, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'operationId' })
    operation: Operation;
}