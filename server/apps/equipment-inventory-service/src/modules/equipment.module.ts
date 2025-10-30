import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Equipment } from '../entities/equipment.entity';
import { EquipmentService } from '../services/equipment.service';
import { EquipmentController } from '../controllers/equipment.controller';

@Module({
    imports: [TypeOrmModule.forFeature([Equipment])],
    controllers: [EquipmentController],
    providers: [EquipmentService],
    exports: [EquipmentService],
})
export class EquipmentModule { }