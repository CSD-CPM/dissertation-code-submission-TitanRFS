import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { Transaction } from './transaction.entity';

export enum AccountType {
    CASH = 'CASH',
    BANK = 'BANK',
    EXPENSE = 'EXPENSE',
    REVENUE = 'REVENUE',
    ASSET = 'ASSET',
    LIABILITY = 'LIABILITY',
    EQUITY = 'EQUITY'
}

@Entity('accounts')
export class Account {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'tenant_id' })
    tenantId: string;

    @Column({ length: 100 })
    name: string;

    @Column({
        type: 'enum',
        enum: AccountType,
    })
    type: AccountType;

    @Column({ length: 500, nullable: true })
    description?: string;

    @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
    balance: number;

    @Column({ length: 10, nullable: true })
    currency?: string;

    @Column({ name: 'is_active', default: true })
    isActive: boolean;

    @Column({ type: 'jsonb', nullable: true })
    metadata?: Record<string, any>;

    @OneToMany(() => Transaction, transaction => transaction.account)
    transactions: Transaction[];

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}