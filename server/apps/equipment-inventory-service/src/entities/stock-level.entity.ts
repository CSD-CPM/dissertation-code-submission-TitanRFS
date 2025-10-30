import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    ManyToOne,
    JoinColumn,
    OneToMany,
    Index,
    BeforeInsert,
    BeforeUpdate,
} from 'typeorm';
import { InventoryItem } from './inventory-item.entity';
import { StockMovement } from './stock-movement.entity';

@Entity('stock_levels')
@Index(['itemId'])
@Index(['batchNumber'])
@Index(['expiryDate'])
@Index(['location'])
export class StockLevel {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column('uuid')
    itemId: string;

    @Column('decimal', { precision: 12, scale: 3, default: 0 })
    quantity: number;

    @Column('decimal', { precision: 12, scale: 3, default: 0 })
    reservedQuantity: number;

    @Column({ length: 100, nullable: true })
    batchNumber?: string;

    @Column('date', { nullable: true })
    expiryDate?: Date;

    @Column({ length: 200, nullable: true })
    location?: string;

    @Column('decimal', { precision: 10, scale: 2, nullable: true })
    unitCost?: number;

    @Column('decimal', { precision: 12, scale: 2, nullable: true })
    totalValue?: number;

    @Column('timestamp', { default: () => 'CURRENT_TIMESTAMP' })
    lastUpdated: Date;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;

    @ManyToOne(() => InventoryItem, (item) => item.stockLevels, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'itemId' })
    item: InventoryItem;

    @OneToMany(() => StockMovement, (movement) => movement.stockLevel)
    movements: StockMovement[];

    get availableQuantity(): number {
        return Math.max(0, this.quantity - this.reservedQuantity);
    }

    get isExpired(): boolean {
        return this.expiryDate ? new Date() > this.expiryDate : false;
    }

    get isExpiringSoon(): boolean {
        if (!this.expiryDate) return false;
        const daysUntilExpiry = Math.ceil((this.expiryDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
        return daysUntilExpiry <= 30 && daysUntilExpiry > 0;
    }

    @BeforeInsert()
    @BeforeUpdate()
    calculateTotalValue() {
        if (this.unitCost && this.quantity) {
            this.totalValue = this.unitCost * this.quantity;
        }
        this.lastUpdated = new Date();
    }
}