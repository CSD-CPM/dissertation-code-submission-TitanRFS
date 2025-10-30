import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MaintenanceRecord } from '../entities/maintenance-record.entity';
import { Equipment } from '../entities/equipment.entity';
import { MaintenanceService } from '../services/maintenance.service';
import { MaintenanceController } from '../controllers/maintenance.controller';

@Module({
    imports: [TypeOrmModule.forFeature([MaintenanceRecord, Equipment])],
    controllers: [MaintenanceController],
    providers: [MaintenanceService],
    exports: [MaintenanceService],
})
export class MaintenanceModule { }