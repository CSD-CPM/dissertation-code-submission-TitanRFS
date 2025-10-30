import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { MaintenanceRecord, MaintenanceStatus, MaintenanceType } from '../entities/maintenance-record.entity';
import { Equipment, EquipmentStatus } from '../entities/equipment.entity';

export interface CreateMaintenanceRecord {
    equipmentId: string;
    type: MaintenanceType;
    title: string;
    description?: string;
    scheduledDate: Date;
    operatingHoursAtService?: number;
    cost?: number;
    performedBy?: string;
    serviceProvider?: string;
    partsUsed?: string[];
    workPerformed?: string;
    notes?: string;
}

export interface UpdateMaintenanceRecord {
    type?: MaintenanceType;
    status?: MaintenanceStatus;
    title?: string;
    description?: string;
    scheduledDate?: Date;
    completedDate?: Date;
    operatingHoursAtService?: number;
    cost?: number;
    performedBy?: string;
    serviceProvider?: string;
    partsUsed?: string[];
    workPerformed?: string;
    notes?: string;
    nextServiceDue?: Date;
}

@Injectable()
export class MaintenanceService {
    constructor(
        @InjectRepository(MaintenanceRecord)
        private maintenanceRepository: Repository<MaintenanceRecord>,
        @InjectRepository(Equipment)
        private equipmentRepository: Repository<Equipment>,
    ) { }

    async create(createMaintenanceData: CreateMaintenanceRecord): Promise<MaintenanceRecord> {
        // Verify equipment exists
        const equipment = await this.equipmentRepository.findOne({
            where: { id: createMaintenanceData.equipmentId },
        });

        if (!equipment) {
            throw new NotFoundException(`Equipment with ID ${createMaintenanceData.equipmentId} not found`);
        }

        const maintenance = this.maintenanceRepository.create(createMaintenanceData);
        return this.maintenanceRepository.save(maintenance);
    }

    async findAll(
        page: number = 1,
        limit: number = 10,
        equipmentId?: string,
        type?: MaintenanceType,
        status?: MaintenanceStatus,
        startDate?: Date,
        endDate?: Date,
    ): Promise<{ data: MaintenanceRecord[]; total: number; page: number; limit: number }> {
        const queryBuilder = this.maintenanceRepository.createQueryBuilder('maintenance')
            .leftJoinAndSelect('maintenance.equipment', 'equipment');

        if (equipmentId) {
            queryBuilder.andWhere('maintenance.equipmentId = :equipmentId', { equipmentId });
        }

        if (type) {
            queryBuilder.andWhere('maintenance.type = :type', { type });
        }

        if (status) {
            queryBuilder.andWhere('maintenance.status = :status', { status });
        }

        if (startDate) {
            queryBuilder.andWhere('maintenance.scheduledDate >= :startDate', { startDate });
        }

        if (endDate) {
            queryBuilder.andWhere('maintenance.scheduledDate <= :endDate', { endDate });
        }

        const [data, total] = await queryBuilder
            .orderBy('maintenance.scheduledDate', 'DESC')
            .skip((page - 1) * limit)
            .take(limit)
            .getManyAndCount();

        return { data, total, page, limit };
    }

    async findOne(id: string): Promise<MaintenanceRecord> {
        const maintenance = await this.maintenanceRepository.findOne({
            where: { id },
            relations: ['equipment'],
        });

        if (!maintenance) {
            throw new NotFoundException(`Maintenance record with ID ${id} not found`);
        }

        return maintenance;
    }

    async update(id: string, updateMaintenanceData: UpdateMaintenanceRecord): Promise<MaintenanceRecord> {
        const maintenance = await this.findOne(id);

        Object.assign(maintenance, updateMaintenanceData);
        return this.maintenanceRepository.save(maintenance);
    }

    async startMaintenance(id: string): Promise<MaintenanceRecord> {
        const maintenance = await this.findOne(id);

        if (maintenance.status !== MaintenanceStatus.SCHEDULED) {
            throw new ConflictException('Only scheduled maintenance can be started');
        }

        maintenance.status = MaintenanceStatus.IN_PROGRESS;

        // Update equipment status to maintenance
        const equipment = await this.equipmentRepository.findOne({
            where: { id: maintenance.equipmentId },
        });

        if (equipment) {
            equipment.status = EquipmentStatus.MAINTENANCE;
            await this.equipmentRepository.save(equipment);
        }

        return this.maintenanceRepository.save(maintenance);
    }

    async completeMaintenance(
        id: string,
        completionData: {
            workPerformed?: string;
            partsUsed?: string[];
            cost?: number;
            notes?: string;
            nextServiceDue?: Date;
        },
    ): Promise<MaintenanceRecord> {
        const maintenance = await this.findOne(id);

        if (maintenance.status !== MaintenanceStatus.IN_PROGRESS) {
            throw new ConflictException('Only maintenance in progress can be completed');
        }

        maintenance.status = MaintenanceStatus.COMPLETED;
        maintenance.completedDate = new Date();

        if (completionData.workPerformed) {
            maintenance.workPerformed = completionData.workPerformed;
        }
        if (completionData.partsUsed) {
            maintenance.partsUsed = completionData.partsUsed;
        }
        if (completionData.cost) {
            maintenance.cost = completionData.cost;
        }
        if (completionData.notes) {
            maintenance.notes = completionData.notes;
        }
        if (completionData.nextServiceDue) {
            maintenance.nextServiceDue = completionData.nextServiceDue;
        }

        // Update equipment status back to active and service dates
        const equipment = await this.equipmentRepository.findOne({
            where: { id: maintenance.equipmentId },
        });

        if (equipment) {
            equipment.status = EquipmentStatus.ACTIVE;
            equipment.lastServiceDate = new Date();
            if (completionData.nextServiceDue) {
                equipment.nextServiceDue = completionData.nextServiceDue;
            }
            await this.equipmentRepository.save(equipment);
        }

        return this.maintenanceRepository.save(maintenance);
    }

    async cancelMaintenance(id: string, reason?: string): Promise<MaintenanceRecord> {
        const maintenance = await this.findOne(id);

        if (maintenance.status === MaintenanceStatus.COMPLETED) {
            throw new ConflictException('Cannot cancel completed maintenance');
        }

        // Update equipment status back to active if it was in maintenance
        if (maintenance.status === MaintenanceStatus.IN_PROGRESS) {
            const equipment = await this.equipmentRepository.findOne({
                where: { id: maintenance.equipmentId },
            });

            if (equipment && equipment.status === EquipmentStatus.MAINTENANCE) {
                equipment.status = EquipmentStatus.ACTIVE;
                await this.equipmentRepository.save(equipment);
            }
        }

        maintenance.status = MaintenanceStatus.CANCELLED;
        if (reason) {
            maintenance.notes = maintenance.notes
                ? `${maintenance.notes}\nCancellation reason: ${reason}`
                : `Cancellation reason: ${reason}`;
        }

        return this.maintenanceRepository.save(maintenance);
    }

    async remove(id: string): Promise<void> {
        const maintenance = await this.findOne(id);

        if (maintenance.status === MaintenanceStatus.IN_PROGRESS) {
            throw new ConflictException('Cannot delete maintenance that is in progress');
        }

        await this.maintenanceRepository.remove(maintenance);
    }

    async findByEquipment(equipmentId: string): Promise<MaintenanceRecord[]> {
        return this.maintenanceRepository.find({
            where: { equipmentId },
            relations: ['equipment'],
            order: { scheduledDate: 'DESC' },
        });
    }

    async findOverdue(): Promise<MaintenanceRecord[]> {
        const today = new Date();
        return this.maintenanceRepository.createQueryBuilder('maintenance')
            .leftJoinAndSelect('maintenance.equipment', 'equipment')
            .where('maintenance.scheduledDate < :today', { today })
            .andWhere('maintenance.status = :status', { status: MaintenanceStatus.SCHEDULED })
            .orderBy('maintenance.scheduledDate', 'ASC')
            .getMany();
    }

    async findUpcoming(days: number = 30): Promise<MaintenanceRecord[]> {
        const today = new Date();
        const futureDate = new Date();
        futureDate.setDate(today.getDate() + days);

        return this.maintenanceRepository.createQueryBuilder('maintenance')
            .leftJoinAndSelect('maintenance.equipment', 'equipment')
            .where('maintenance.scheduledDate BETWEEN :today AND :futureDate', { today, futureDate })
            .andWhere('maintenance.status = :status', { status: MaintenanceStatus.SCHEDULED })
            .orderBy('maintenance.scheduledDate', 'ASC')
            .getMany();
    }

    async getMaintenanceStats(equipmentId?: string): Promise<{
        total: number;
        scheduled: number;
        inProgress: number;
        completed: number;
        overdue: number;
        totalCost: number;
        averageCost: number;
        preventiveCount: number;
        correctiveCount: number;
    }> {
        const queryBuilder = this.maintenanceRepository.createQueryBuilder('maintenance');

        if (equipmentId) {
            queryBuilder.where('maintenance.equipmentId = :equipmentId', { equipmentId });
        }

        const records = await queryBuilder.getMany();

        const total = records.length;
        const scheduled = records.filter(r => r.status === MaintenanceStatus.SCHEDULED).length;
        const inProgress = records.filter(r => r.status === MaintenanceStatus.IN_PROGRESS).length;
        const completed = records.filter(r => r.status === MaintenanceStatus.COMPLETED).length;
        const overdue = records.filter(r => r.isOverdue).length;
        const totalCost = records.reduce((sum, r) => sum + (r.cost || 0), 0);
        const averageCost = completed > 0 ? totalCost / completed : 0;
        const preventiveCount = records.filter(r => r.type === MaintenanceType.PREVENTIVE).length;
        const correctiveCount = records.filter(r => r.type === MaintenanceType.CORRECTIVE).length;

        return {
            total,
            scheduled,
            inProgress,
            completed,
            overdue,
            totalCost: Math.round(totalCost * 100) / 100,
            averageCost: Math.round(averageCost * 100) / 100,
            preventiveCount,
            correctiveCount,
        };
    }

    async schedulePreventiveMaintenance(
        equipmentId: string,
        intervalDays: number,
        maintenanceType: MaintenanceType = MaintenanceType.PREVENTIVE,
    ): Promise<MaintenanceRecord[]> {
        const equipment = await this.equipmentRepository.findOne({
            where: { id: equipmentId },
        });

        if (!equipment) {
            throw new NotFoundException(`Equipment with ID ${equipmentId} not found`);
        }

        const scheduledRecords: MaintenanceRecord[] = [];
        const startDate = equipment.nextServiceDue || new Date();

        // Schedule next 4 maintenance sessions
        for (let i = 0; i < 4; i++) {
            const scheduledDate = new Date(startDate);
            scheduledDate.setDate(scheduledDate.getDate() + (intervalDays * i));

            const maintenance = this.maintenanceRepository.create({
                equipmentId,
                type: maintenanceType,
                title: `Scheduled ${maintenanceType} maintenance`,
                description: `Preventive maintenance for ${equipment.name}`,
                scheduledDate,
            });

            const savedMaintenance = await this.maintenanceRepository.save(maintenance);
            scheduledRecords.push(savedMaintenance);
        }

        return scheduledRecords;
    }
}