import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import databaseConfig from './config/database.config';
import { EquipmentModule } from './modules/equipment.module';
import { MaintenanceModule } from './modules/maintenance.module';
import { InventoryModule } from './modules/inventory.module';
import { StockModule } from './modules/stock.module';
import { SupplierModule } from './modules/supplier.module';
import { HealthModule } from './modules/health.module';
import { LivestockModule } from './modules/livestock.module';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            load: [databaseConfig],
            envFilePath: ['.env.local', '.env'],
        }),
        TypeOrmModule.forRootAsync({
            inject: [ConfigService],
            useFactory: (configService: ConfigService) =>
                configService.get('database'),
        }),
        EquipmentModule,
        MaintenanceModule,
        InventoryModule,
        StockModule,
        SupplierModule,
        LivestockModule,
        HealthModule,
    ],
})
export class AppModule { }