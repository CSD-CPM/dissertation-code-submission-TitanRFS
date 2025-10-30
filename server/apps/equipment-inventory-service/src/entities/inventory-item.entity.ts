import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    OneToMany,
    ManyToOne,
    JoinColumn,
    Index,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { StockLevel } from './stock-level.entity';
import { Supplier } from './supplier.entity';
import { StockMovement } from './stock-movement.entity';

export enum ItemCategory {
    FEED = 'feed',
    SEEDS = 'seeds',
    FERTILIZER = 'fertilizer',
    PESTICIDE = 'pesticide',
    HERBICIDE = 'herbicide',
    FUEL = 'fuel',
    PARTS = 'parts',
    TOOLS = 'tools',
    SUPPLIES = 'supplies',
    OTHER = 'other',
}

export enum ItemUnit {
    KG = 'kg',
    LB = 'lb',
    LITER = 'liter',
    GALLON = 'gallon',
    TONS = 'tons',
    PIECE = 'piece',
    BAG = 'bag',
    BOX = 'box',
    BOTTLE = 'bottle',
    PACK = 'pack',
    OTHER = 'other',
}

@Entity('inventory_items')
@Index(['category'])
@Index(['sku'], { unique: true, where: 'sku IS NOT NULL' })
@Index(['barcode'], { unique: true, where: 'barcode IS NOT NULL' })
@Index(['isActive'])
export class InventoryItem {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ length: 200 })
    name: string;

    @Column('text', { nullable: true })
    description?: string;

    @Column({
        type: 'enum',
        enum: ItemCategory,
    })
    category: ItemCategory;

    @Column({ length: 100, nullable: true, unique: true })
    sku?: string;

    @Column({ length: 100, nullable: true, unique: true })
    barcode?: string;

    @Column({
        type: 'enum',
        enum: ItemUnit,
    })
    unit: ItemUnit;

    @Column('decimal', { precision: 10, scale: 2, nullable: true })
    unitCost?: number;

    @Column('decimal', { precision: 10, scale: 2, default: 0 })
    reorderLevel: number;

    @Column('decimal', { precision: 10, scale: 2, nullable: true })
    maxStockLevel?: number;

    @Column({ length: 200, nullable: true })
    location?: string;

    @Column({ nullable: true })
    supplierId?: string;

    @ManyToOne(() => Supplier, (supplier) => supplier.inventoryItems, { nullable: true })
    @JoinColumn({ name: 'supplierId' })
    supplier?: Supplier;

    @Column({ default: false })
    expiryTracking: boolean;

    @Column({ default: false })
    batchTracking: boolean;

    @Column({ default: true })
    isActive: boolean;

    @Column('text', { nullable: true })
    notes?: string;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;

    @OneToMany(() => StockLevel, (stockLevel) => stockLevel.item)
    stockLevels: StockLevel[];

    @OneToMany(() => StockMovement, (movement) => movement.item)
    movements: StockMovement[];

    get totalQuantity(): number {
        return this.stockLevels?.reduce((sum, level) => sum + level.quantity, 0) || 0;
    }

    get availableQuantity(): number {
        return this.stockLevels?.reduce((sum, level) => sum + level.availableQuantity, 0) || 0;
    }

    // Frontend compatibility properties - calculated and added by service
    currentStock?: number;
    minimumStock?: number;
    maximumStock?: number;

    get totalValue(): number {
        return this.stockLevels?.reduce((sum, level) => sum + (level.totalValue || 0), 0) || 0;
    }

    get isLowStock(): boolean {
        return this.availableQuantity <= this.reorderLevel;
    }

    get isOverStock(): boolean {
        return this.maxStockLevel ? this.totalQuantity > this.maxStockLevel : false;
    }
}