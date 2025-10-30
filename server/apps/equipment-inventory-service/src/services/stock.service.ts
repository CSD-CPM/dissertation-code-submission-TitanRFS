import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { StockLevel } from '../entities/stock-level.entity';
import { StockMovement, MovementType, MovementReason } from '../entities/stock-movement.entity';
import { InventoryItem } from '../entities/inventory-item.entity';
import { CreateStockLevel, UpdateStockLevel } from '../schemas/stock-level.schema';
import { CreateStockMovement } from '../schemas/stock-movement.schema';

@Injectable()
export class StockService {
    constructor(
        @InjectRepository(StockLevel)
        private stockLevelRepository: Repository<StockLevel>,
        @InjectRepository(StockMovement)
        private stockMovementRepository: Repository<StockMovement>,
        @InjectRepository(InventoryItem)
        private inventoryRepository: Repository<InventoryItem>,
        private dataSource: DataSource,
    ) { }

    async createStockLevel(createStockData: CreateStockLevel): Promise<StockLevel> {
        const item = await this.inventoryRepository.findOne({
            where: { id: createStockData.itemId },
        });

        if (!item) {
            throw new NotFoundException(`Inventory item with ID ${createStockData.itemId} not found`);
        }

        const stockLevel = this.stockLevelRepository.create(createStockData);
        return this.stockLevelRepository.save(stockLevel);
    }

    async findStockLevels(
        page: number = 1,
        limit: number = 10,
        itemId?: string,
        location?: string,
    ): Promise<{ data: StockLevel[]; total: number; page: number; limit: number }> {
        const queryBuilder = this.stockLevelRepository.createQueryBuilder('stock')
            .leftJoinAndSelect('stock.item', 'item');

        if (itemId) {
            queryBuilder.andWhere('stock.itemId = :itemId', { itemId });
        }

        if (location) {
            queryBuilder.andWhere('stock.location ILIKE :location', { location: `%${location}%` });
        }

        const [data, total] = await queryBuilder
            .orderBy('stock.lastUpdated', 'DESC')
            .skip((page - 1) * limit)
            .take(limit)
            .getManyAndCount();

        return { data, total, page, limit };
    }

    async findMovements(
        page: number = 1,
        limit: number = 10,
        itemId?: string,
        type?: MovementType,
    ): Promise<{ data: StockMovement[]; total: number; page: number; limit: number }> {
        const queryBuilder = this.stockMovementRepository.createQueryBuilder('movement')
            .leftJoinAndSelect('movement.item', 'item')
            .leftJoinAndSelect('movement.stockLevel', 'stockLevel');

        if (itemId) {
            queryBuilder.andWhere('movement.itemId = :itemId', { itemId });
        }

        if (type) {
            queryBuilder.andWhere('movement.type = :type', { type });
        }

        const [data, total] = await queryBuilder
            .orderBy('movement.movementDate', 'DESC')
            .skip((page - 1) * limit)
            .take(limit)
            .getManyAndCount();

        return { data, total, page, limit };
    }

    async createMovement(createMovementData: CreateStockMovement): Promise<StockMovement> {
        return this.dataSource.transaction(async manager => {
            const item = await manager.findOne(InventoryItem, {
                where: { id: createMovementData.itemId },
            });

            if (!item) {
                throw new NotFoundException(`Inventory item with ID ${createMovementData.itemId} not found`);
            }

            const movement = manager.create(StockMovement, createMovementData);
            const savedMovement = await manager.save(movement);

            // Update stock levels based on movement type
            if (movement.type === MovementType.IN) {
                await this.handleInboundMovement(manager, movement);
            } else if (movement.type === MovementType.OUT) {
                await this.handleOutboundMovement(manager, movement);
            }

            return savedMovement;
        });
    }

    private async handleInboundMovement(manager: any, movement: StockMovement): Promise<void> {
        let stockLevel = await manager.findOne(StockLevel, {
            where: {
                itemId: movement.itemId,
                location: movement.toLocation || null,
            },
        });

        if (!stockLevel) {
            // Create new stock level if none exists
            stockLevel = manager.create(StockLevel, {
                itemId: movement.itemId,
                quantity: Number(movement.quantity),
                location: movement.toLocation,
                unitCost: movement.unitCost,
            });
        } else {
            // Add to existing stock level, ensuring proper number conversion
            stockLevel.quantity = Number(stockLevel.quantity) + Number(movement.quantity);
        }

        await manager.save(stockLevel);
    }

    private async handleOutboundMovement(manager: any, movement: StockMovement): Promise<void> {
        const stockLevel = await manager.findOne(StockLevel, {
            where: {
                itemId: movement.itemId,
                location: movement.fromLocation || null,
            },
        });

        if (!stockLevel) {
            throw new NotFoundException('Stock level not found for outbound movement');
        }

        if (stockLevel.availableQuantity < movement.quantity) {
            throw new ConflictException('Insufficient stock available');
        }

        stockLevel.quantity -= movement.quantity;
        await manager.save(stockLevel);
    }

    async getStockSummary(): Promise<{
        totalItems: number;
        totalValue: number;
        lowStockItems: number;
        expiringItems: number;
    }> {
        const stockLevels = await this.stockLevelRepository.find({
            relations: ['item'],
        });

        const totalItems = stockLevels.length;
        const totalValue = stockLevels.reduce((sum, level) => sum + (level.totalValue || 0), 0);
        const lowStockItems = stockLevels.filter(level => level.item.isLowStock).length;
        const expiringItems = stockLevels.filter(level => level.isExpiringSoon).length;

        return {
            totalItems,
            totalValue: Math.round(totalValue * 100) / 100,
            lowStockItems,
            expiringItems,
        };
    }

    /**
     * Initialize stock levels for items that don't have any stock levels
     * This is useful for items created before stock tracking was implemented
     */
    async initializeStockLevels(): Promise<{ itemsInitialized: number; message: string }> {
        return this.dataSource.transaction(async manager => {
            // Find all items that don't have any stock levels
            const itemsWithoutStock = await manager
                .createQueryBuilder(InventoryItem, 'item')
                .leftJoin('item.stockLevels', 'stockLevel')
                .where('stockLevel.id IS NULL')
                .andWhere('item.isActive = true')
                .getMany();

            let itemsInitialized = 0;

            for (const item of itemsWithoutStock) {
                // Create an initial stock level with 0 quantity
                const stockLevel = manager.create(StockLevel, {
                    itemId: item.id,
                    quantity: 0,
                    reservedQuantity: 0,
                    location: item.location || 'Default',
                    unitCost: item.unitCost,
                });

                await manager.save(stockLevel);
                itemsInitialized++;
            }

            return {
                itemsInitialized,
                message: `Initialized stock levels for ${itemsInitialized} items. You can now add stock through movements.`
            };
        });
    }

    /**
     * Add initial stock to an item by creating an inbound movement
     */
    async addInitialStock(
        itemId: string,
        quantity: number,
        unitCost?: number,
        location?: string,
        performedBy: string = 'system',
        notes?: string
    ): Promise<StockMovement> {
        const createMovementData: CreateStockMovement = {
            itemId,
            type: MovementType.IN,
            reason: MovementReason.ADJUSTMENT,
            quantity,
            unitCost,
            toLocation: location,
            performedBy,
            notes: notes || 'Initial stock entry',
            movementDate: new Date(),
        };

        return this.createMovement(createMovementData);
    }
}