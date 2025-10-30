import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    ManyToOne,
    JoinColumn,
    Index,
    BeforeInsert,
} from 'typeorm';
import { InventoryItem } from './inventory-item.entity';
import { StockLevel } from './stock-level.entity';

export enum MovementType {
    IN = 'in',
    OUT = 'out',
    TRANSFER = 'transfer',
    ADJUSTMENT = 'adjustment',
    RETURN = 'return',
    WASTE = 'waste',
}

export enum MovementReason {
    PURCHASE = 'purchase',
    SALE = 'sale',
    USE = 'use',
    CONSUMPTION = 'consumption',
    TRANSFER = 'transfer',
    ADJUSTMENT = 'adjustment',
    RETURN = 'return',
    EXPIRED = 'expired',
    DAMAGED = 'damaged',
    LOST = 'lost',
    OTHER = 'other',
}

@Entity('stock_movements')
@Index(['itemId'])
@Index(['stockLevelId'])
@Index(['type'])
@Index(['reason'])
@Index(['movementDate'])
@Index(['performedBy'])
@Index(['referenceType', 'referenceId'])
export class StockMovement {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column('uuid')
    itemId: string;

    @Column('uuid', { nullable: true })
    stockLevelId?: string;

    @Column({
        type: 'enum',
        enum: MovementType,
    })
    type: MovementType;

    @Column({
        type: 'enum',
        enum: MovementReason,
    })
    reason: MovementReason;

    @Column('decimal', { precision: 12, scale: 3 })
    quantity: number;

    @Column('decimal', { precision: 10, scale: 2, nullable: true })
    unitCost?: number;

    @Column('decimal', { precision: 12, scale: 2, nullable: true })
    totalCost?: number;

    @Column({ length: 200, nullable: true })
    fromLocation?: string;

    @Column({ length: 200, nullable: true })
    toLocation?: string;

    @Column({ length: 100, nullable: true })
    batchNumber?: string;

    @Column({ length: 100, nullable: true })
    referenceNumber?: string;

    @Column({ length: 50, nullable: true })
    referenceType?: string;

    @Column('uuid', { nullable: true })
    referenceId?: string;

    @Column('uuid')
    performedBy: string;

    @Column('text', { nullable: true })
    notes?: string;

    @Column('timestamp', { default: () => 'CURRENT_TIMESTAMP' })
    movementDate: Date;

    @CreateDateColumn()
    createdAt: Date;

    @ManyToOne(() => InventoryItem, (item) => item.movements, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'itemId' })
    item: InventoryItem;

    @ManyToOne(() => StockLevel, (stockLevel) => stockLevel.movements, { onDelete: 'SET NULL' })
    @JoinColumn({ name: 'stockLevelId' })
    stockLevel?: StockLevel;

    @BeforeInsert()
    calculateTotalCost() {
        if (this.unitCost && this.quantity) {
            this.totalCost = this.unitCost * this.quantity;
        }
    }

    get isInbound(): boolean {
        return this.type === MovementType.IN || this.type === MovementType.RETURN;
    }

    get isOutbound(): boolean {
        return this.type === MovementType.OUT || this.type === MovementType.WASTE;
    }

    get effectiveQuantity(): number {
        return this.isInbound ? this.quantity : -this.quantity;
    }
}