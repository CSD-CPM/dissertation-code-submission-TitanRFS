import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Account } from './account.entity';
import { Category } from './category.entity';

export enum TransactionType {
    INCOME = 'INCOME',
    EXPENSE = 'EXPENSE',
    TRANSFER = 'TRANSFER'
}

export enum TransactionStatus {
    PENDING = 'PENDING',
    COMPLETED = 'COMPLETED',
    CANCELLED = 'CANCELLED'
}

@Entity('transactions')
export class Transaction {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'tenant_id' })
    tenantId: string;

    @Column({ name: 'account_id' })
    accountId: string;

    @Column({
        type: 'enum',
        enum: TransactionType,
    })
    type: TransactionType;

    @Column({ type: 'decimal', precision: 15, scale: 2 })
    amount: number;

    @Column({ length: 500 })
    description: string;

    @Column({ name: 'category_id', nullable: true })
    categoryId?: string;

    @Column({ type: 'date' })
    date: Date;

    @Column({
        type: 'enum',
        enum: TransactionStatus,
        default: TransactionStatus.COMPLETED
    })
    status: TransactionStatus;

    @Column({ name: 'reference_type', length: 50, nullable: true })
    referenceType?: string; // 'STOCK_MOVEMENT', 'MAINTENANCE', 'TASK', etc.

    @Column({ name: 'reference_id', nullable: true })
    referenceId?: string;

    @Column({ length: 100, nullable: true })
    receipt?: string; // Receipt number or file reference

    @Column({ type: 'jsonb', nullable: true })
    metadata?: Record<string, any>;

    @ManyToOne(() => Account, account => account.transactions)
    @JoinColumn({ name: 'account_id' })
    account: Account;

    @ManyToOne(() => Category, category => category.transactions, { nullable: true })
    @JoinColumn({ name: 'category_id' })
    category?: Category;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}