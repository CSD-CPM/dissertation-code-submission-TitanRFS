import { registerAs } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { Equipment } from '../entities/equipment.entity';
import { MaintenanceRecord } from '../entities/maintenance-record.entity';
import { InventoryItem } from '../entities/inventory-item.entity';
import { StockLevel } from '../entities/stock-level.entity';
import { StockMovement } from '../entities/stock-movement.entity';
import { Supplier } from '../entities/supplier.entity';
import { Livestock } from '../entities/livestock.entity';
import { MilkProduction } from '../entities/milk-production.entity';
import { FeedRation } from '../entities/feed-ration.entity';
import { FeedingEvent } from '../entities/feeding-event.entity';
import { FeedingSchedule } from '../entities/feeding-schedule.entity';
import { LivestockGroup } from '../entities/livestock-group.entity';
import { LivestockGroupMember } from '../entities/livestock-group-member.entity';
import { GroupMilkProduction } from '../entities/group-milk-production.entity';

export default registerAs(
    'database',
    (): TypeOrmModuleOptions => ({
        type: 'postgres',
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT, 10) || 5432,
        username: process.env.DB_USERNAME || 'postgres',
        password: process.env.DB_PASSWORD || 'postgres',
        database: process.env.DB_NAME || 'equipment_inventory_service',
        entities: [Equipment, MaintenanceRecord, InventoryItem, StockLevel, StockMovement, Supplier, Livestock, MilkProduction, FeedRation, FeedingEvent, FeedingSchedule, LivestockGroup, LivestockGroupMember, GroupMilkProduction],
        synchronize: process.env.DB_SYNCHRONIZE === 'true',
        logging: process.env.DB_LOGGING === 'true',
        ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
    }),
);