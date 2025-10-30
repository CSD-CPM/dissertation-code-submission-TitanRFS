import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InventoryItem } from '../entities/inventory-item.entity';
import { Supplier } from '../entities/supplier.entity';
import { StockLevel } from '../entities/stock-level.entity';
import { InventoryService } from '../services/inventory.service';
import { InventoryController } from '../controllers/inventory.controller';

@Module({
    imports: [TypeOrmModule.forFeature([InventoryItem, Supplier, StockLevel])],
    controllers: [InventoryController],
    providers: [InventoryService],
    exports: [InventoryService],
})
export class InventoryModule { }