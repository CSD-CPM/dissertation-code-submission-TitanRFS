import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StockLevel } from '../entities/stock-level.entity';
import { StockMovement } from '../entities/stock-movement.entity';
import { InventoryItem } from '../entities/inventory-item.entity';
import { StockService } from '../services/stock.service';
import { StockController } from '../controllers/stock.controller';
import { StockMovementsController } from '../controllers/stock-movements.controller';

@Module({
    imports: [TypeOrmModule.forFeature([StockLevel, StockMovement, InventoryItem])],
    controllers: [StockController, StockMovementsController],
    providers: [StockService],
    exports: [StockService],
})
export class StockModule { }