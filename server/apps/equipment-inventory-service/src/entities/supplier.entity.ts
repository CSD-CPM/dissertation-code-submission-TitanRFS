import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    OneToMany,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { InventoryItem } from './inventory-item.entity';

export enum SupplierCategory {
    EQUIPMENT = 'equipment',
    SUPPLIES = 'supplies',
    SERVICES = 'services',
    SEEDS = 'seeds',
    CHEMICALS = 'chemicals',
    OTHER = 'other',
}

export enum SupplierStatus {
    ACTIVE = 'active',
    INACTIVE = 'inactive',
}

@Entity('suppliers')
export class Supplier {
    @ApiProperty({ description: 'Unique identifier' })
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @ApiProperty({ description: 'Supplier name' })
    @Column({ length: 200 })
    name: string;

    @ApiProperty({ description: 'Contact person name', required: false })
    @Column({ length: 100, nullable: true })
    contactPerson?: string;

    @ApiProperty({ description: 'Email address', required: false })
    @Column({ length: 100, nullable: true })
    email?: string;

    @ApiProperty({ description: 'Phone number', required: false })
    @Column({ length: 20, nullable: true })
    phone?: string;

    @ApiProperty({ description: 'Business address', required: false })
    @Column({ type: 'text', nullable: true })
    address?: string;

    @ApiProperty({ 
        description: 'Supplier category',
        enum: SupplierCategory,
        example: SupplierCategory.SUPPLIES
    })
    @Column({
        type: 'enum',
        enum: SupplierCategory,
        default: SupplierCategory.OTHER,
    })
    category: SupplierCategory;

    @ApiProperty({ 
        description: 'Supplier status',
        enum: SupplierStatus,
        example: SupplierStatus.ACTIVE
    })
    @Column({
        type: 'enum',
        enum: SupplierStatus,
        default: SupplierStatus.ACTIVE,
    })
    status: SupplierStatus;

    @ApiProperty({ description: 'Payment terms', required: false })
    @Column({ length: 100, nullable: true })
    paymentTerms?: string;

    @ApiProperty({ description: 'Additional notes', required: false })
    @Column({ type: 'text', nullable: true })
    notes?: string;

    @ApiProperty({ description: 'Inventory items from this supplier' })
    @OneToMany(() => InventoryItem, (item) => item.supplier)
    inventoryItems?: InventoryItem[];

    @ApiProperty({ description: 'Creation timestamp' })
    @CreateDateColumn()
    createdAt: Date;

    @ApiProperty({ description: 'Last update timestamp' })
    @UpdateDateColumn()
    updatedAt: Date;
}
