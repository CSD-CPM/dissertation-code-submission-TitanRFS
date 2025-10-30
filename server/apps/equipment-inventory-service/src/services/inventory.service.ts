import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { InventoryItem, ItemCategory } from '../entities/inventory-item.entity';
import { StockLevel } from '../entities/stock-level.entity';
import { CreateInventoryItem, UpdateInventoryItem } from '../schemas/inventory-item.schema';

@Injectable()
export class InventoryService {
    constructor(
        @InjectRepository(InventoryItem)
        private inventoryRepository: Repository<InventoryItem>,
        @InjectRepository(StockLevel)
        private stockLevelRepository: Repository<StockLevel>,
        private dataSource: DataSource,
    ) { }

    async create(createItemData: CreateInventoryItem): Promise<InventoryItem> {
        return this.dataSource.transaction(async manager => {
            // Check if SKU already exists
            if (createItemData.sku) {
                const existingItem = await manager.findOne(InventoryItem, {
                    where: { sku: createItemData.sku },
                });

                if (existingItem) {
                    throw new ConflictException('Item with this SKU already exists');
                }
            }

            // Check if barcode already exists
            if (createItemData.barcode) {
                const existingItem = await manager.findOne(InventoryItem, {
                    where: { barcode: createItemData.barcode },
                });

                if (existingItem) {
                    throw new ConflictException('Item with this barcode already exists');
                }
            }

            // Map frontend field names to backend field names
            const itemData: any = { ...createItemData };
            
            // Map minimumStock to reorderLevel if provided
            if ('minimumStock' in itemData && itemData.minimumStock !== undefined) {
                itemData.reorderLevel = itemData.minimumStock;
                delete itemData.minimumStock;
            }
            
            // Map maximumStock to maxStockLevel if provided
            if ('maximumStock' in itemData && itemData.maximumStock !== undefined) {
                itemData.maxStockLevel = itemData.maximumStock;
                delete itemData.maximumStock;
            }
            
            // Extract currentStock to use for initial stock level
            const currentStock = itemData.currentStock || 0;
            delete itemData.currentStock;

            // Create the inventory item
            const item = manager.create(InventoryItem, itemData);
            const savedItem = await manager.save(item);

            // Automatically create an initial stock level using the currentStock value
            // This ensures that the item shows up with the correct initial quantity
            const initialStockLevel = manager.create(StockLevel, {
                itemId: savedItem.id,
                quantity: Number(currentStock), // Use the currentStock from the form
                reservedQuantity: 0,
                location: createItemData.location || 'Default',
                unitCost: createItemData.unitCost,
            });

            await manager.save(initialStockLevel);

            // Return the item with its stock levels loaded
            return manager.findOne(InventoryItem, {
                where: { id: savedItem.id },
                relations: ['stockLevels'],
            });
        });
    }

    async findAll(
        page: number = 1,
        limit: number = 10,
        category?: ItemCategory,
        isActive?: boolean,
        lowStock?: boolean,
        supplier?: string,
    ): Promise<{ data: InventoryItem[]; total: number; page: number; limit: number }> {
        const queryBuilder = this.inventoryRepository
            .createQueryBuilder('item')
            .leftJoinAndSelect('item.supplier', 'supplier')
            .leftJoinAndSelect('item.stockLevels', 'stockLevels')
            .leftJoinAndSelect('item.movements', 'movements');

        if (category) {
            queryBuilder.andWhere('item.category = :category', { category });
        }

        if (isActive !== undefined) {
            queryBuilder.andWhere('item.isActive = :isActive', { isActive });
        }

        if (supplier) {
            queryBuilder.andWhere('supplier.name ILIKE :supplier', {
                supplier: `%${supplier}%`,
            });
        }

        const [allData, total] = await queryBuilder
            .orderBy('item.name', 'ASC')
            .skip((page - 1) * limit)
            .take(limit)
            .getManyAndCount();

        // Filter for low stock if requested
        let data = allData;
        if (lowStock) {
            data = allData.filter(item => item.isLowStock);
        }

        // Add computed properties for frontend compatibility
        const enrichedData = data.map(item => ({
            ...item,
            currentStock: item.totalQuantity,
            minimumStock: item.reorderLevel,
            maximumStock: item.maxStockLevel,
        }));

        return { data: enrichedData as InventoryItem[], total, page, limit };
    }

    async findOne(id: string): Promise<InventoryItem> {
        const item = await this.inventoryRepository.findOne({
            where: { id },
            relations: ['stockLevels', 'movements'],
        });

        if (!item) {
            throw new NotFoundException(`Inventory item with ID ${id} not found`);
        }

        // Add computed properties for frontend compatibility
        return {
            ...item,
            currentStock: item.totalQuantity,
            minimumStock: item.reorderLevel,
            maximumStock: item.maxStockLevel,
        } as InventoryItem;
    }

    async findBySku(sku: string): Promise<InventoryItem> {
        const item = await this.inventoryRepository.findOne({
            where: { sku },
            relations: ['stockLevels', 'movements'],
        });

        if (!item) {
            throw new NotFoundException(`Inventory item with SKU ${sku} not found`);
        }

        return item;
    }

    async findByBarcode(barcode: string): Promise<InventoryItem> {
        const item = await this.inventoryRepository.findOne({
            where: { barcode },
            relations: ['stockLevels', 'movements'],
        });

        if (!item) {
            throw new NotFoundException(`Inventory item with barcode ${barcode} not found`);
        }

        return item;
    }

    async update(id: string, updateItemData: UpdateInventoryItem): Promise<InventoryItem> {
        const item = await this.findOne(id);

        // Check SKU uniqueness if being updated
        if (updateItemData.sku && updateItemData.sku !== item.sku) {
            const existingItem = await this.inventoryRepository.findOne({
                where: { sku: updateItemData.sku },
            });

            if (existingItem) {
                throw new ConflictException('Item with this SKU already exists');
            }
        }

        // Check barcode uniqueness if being updated
        if (updateItemData.barcode && updateItemData.barcode !== item.barcode) {
            const existingItem = await this.inventoryRepository.findOne({
                where: { barcode: updateItemData.barcode },
            });

            if (existingItem) {
                throw new ConflictException('Item with this barcode already exists');
            }
        }

        Object.assign(item, updateItemData);
        return this.inventoryRepository.save(item);
    }

    async remove(id: string): Promise<void> {
        const item = await this.findOne(id);
        await this.inventoryRepository.remove(item);
    }

    async findByCategory(category: ItemCategory): Promise<InventoryItem[]> {
        return this.inventoryRepository.find({
            where: { category, isActive: true },
            relations: ['stockLevels'],
            order: { name: 'ASC' },
        });
    }

    async findLowStock(): Promise<InventoryItem[]> {
        const items = await this.inventoryRepository.find({
            where: { isActive: true },
            relations: ['stockLevels'],
        });

        return items.filter(item => item.isLowStock);
    }

    async findExpiring(days: number = 30): Promise<InventoryItem[]> {
        const items = await this.inventoryRepository.find({
            where: { isActive: true, expiryTracking: true },
            relations: ['stockLevels'],
        });

        return items.filter(item =>
            item.stockLevels.some(level => level.isExpiringSoon)
        );
    }

    async getInventoryStats(): Promise<{
        totalItems: number;
        activeItems: number;
        totalValue: number;
        lowStockItems: number;
        expiringItems: number;
        categoryCounts: Record<string, number>;
    }> {
        const items = await this.inventoryRepository.find({
            relations: ['stockLevels'],
        });

        const totalItems = items.length;
        const activeItems = items.filter(item => item.isActive).length;
        const totalValue = items.reduce((sum, item) => sum + item.totalValue, 0);
        const lowStockItems = items.filter(item => item.isLowStock).length;
        const expiringItems = items.filter(item =>
            item.stockLevels.some(level => level.isExpiringSoon)
        ).length;

        const categoryCounts = items.reduce((counts, item) => {
            counts[item.category] = (counts[item.category] || 0) + 1;
            return counts;
        }, {} as Record<string, number>);

        return {
            totalItems,
            activeItems,
            totalValue: Math.round(totalValue * 100) / 100,
            lowStockItems,
            expiringItems,
            categoryCounts,
        };
    }

    async findBySupplier(supplier: string): Promise<InventoryItem[]> {
        return this.inventoryRepository.find({
            where: { 
                supplier: { name: supplier },
                isActive: true 
            },
            relations: ['stockLevels', 'supplier'],
            order: { name: 'ASC' },
        });
    }



    async bulkUpdatePrices(
        supplier: string,
        priceAdjustment: number,
        adjustmentType: 'percentage' | 'fixed' = 'percentage',
    ): Promise<InventoryItem[]> {
        const items = await this.findBySupplier(supplier);
        const updatedItems: InventoryItem[] = [];

        for (const item of items) {
            if (item.unitCost) {
                if (adjustmentType === 'percentage') {
                    item.unitCost = item.unitCost * (1 + priceAdjustment / 100);
                } else {
                    item.unitCost = item.unitCost + priceAdjustment;
                }

                const updatedItem = await this.inventoryRepository.save(item);
                updatedItems.push(updatedItem);
            }
        }

        return updatedItems;
    }

    async generateReorderReport(): Promise<{
        items: InventoryItem[];
        totalItems: number;
        estimatedCost: number;
    }> {
        const lowStockItems = await this.findLowStock();
        const totalItems = lowStockItems.length;
        const estimatedCost = lowStockItems.reduce((sum, item) => {
            const reorderQuantity = (item.maxStockLevel || item.reorderLevel * 2) - item.totalQuantity;
            return sum + (reorderQuantity * (item.unitCost || 0));
        }, 0);

        return {
            items: lowStockItems,
            totalItems,
            estimatedCost: Math.round(estimatedCost * 100) / 100,
        };
    }
}