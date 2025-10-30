import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { Transaction } from './transaction.entity';

export enum CategoryType {
    INCOME = 'INCOME',
    EXPENSE = 'EXPENSE'
}

@Entity('categories')
export class Category {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'tenant_id' })
    tenantId: string;

    @Column({ length: 100 })
    name: string;

    @Column({
        type: 'enum',
        enum: CategoryType,
    })
    type: CategoryType;

    @Column({ length: 500, nullable: true })
    description?: string;

    @Column({ name: 'parent_category_id', nullable: true })
    parentCategoryId?: string;

    @Column({ name: 'is_active', default: true })
    isActive: boolean;

    @Column({ type: 'jsonb', nullable: true })
    metadata?: Record<string, any>;

    @OneToMany(() => Transaction, transaction => transaction.category)
    transactions: Transaction[];

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}