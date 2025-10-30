import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Equipment, EquipmentStatus, EquipmentType } from '../entities/equipment.entity';
import { CreateEquipmentDto, UpdateEquipmentDto } from '../dto/equipment.dto';

@Injectable()
export class EquipmentService {
    constructor(
        @InjectRepository(Equipment)
        private equipmentRepository: Repository<Equipment>,
    ) { }

    async create(createEquipmentData: CreateEquipmentDto): Promise<Equipment> {
        // Check if serial number already exists
        if (createEquipmentData.serialNumber) {
            const existingEquipment = await this.equipmentRepository.findOne({
                where: { serialNumber: createEquipmentData.serialNumber },
            });

            if (existingEquipment) {
                throw new ConflictException('Equipment with this serial number already exists');
            }
        }

        // Transform date strings to Date objects
        const equipmentData = {
            ...createEquipmentData,
            purchaseDate: createEquipmentData.purchaseDate ? new Date(createEquipmentData.purchaseDate) : undefined,
            warrantyExpiry: createEquipmentData.warrantyExpiry ? new Date(createEquipmentData.warrantyExpiry) : undefined,
            insuranceExpiry: createEquipmentData.insuranceExpiry ? new Date(createEquipmentData.insuranceExpiry) : undefined,
            lastServiceDate: createEquipmentData.lastServiceDate ? new Date(createEquipmentData.lastServiceDate) : undefined,
            nextServiceDue: createEquipmentData.nextServiceDue ? new Date(createEquipmentData.nextServiceDue) : undefined,
        };

        const equipment = this.equipmentRepository.create(equipmentData);
        return this.equipmentRepository.save(equipment);
    }

    async findAll(
        page: number = 1,
        limit: number = 10,
        type?: EquipmentType,
        status?: EquipmentStatus,
        manufacturer?: string,
        location?: string,
    ): Promise<{ data: Equipment[]; total: number; page: number; limit: number }> {
        const queryBuilder = this.equipmentRepository.createQueryBuilder('equipment')
            .leftJoinAndSelect('equipment.maintenanceRecords', 'maintenanceRecords');

        if (type) {
            queryBuilder.andWhere('equipment.type = :type', { type });
        }

        if (status) {
            queryBuilder.andWhere('equipment.status = :status', { status });
        }

        if (manufacturer) {
            queryBuilder.andWhere('equipment.manufacturer ILIKE :manufacturer', {
                manufacturer: `%${manufacturer}%`,
            });
        }

        if (location) {
            queryBuilder.andWhere('equipment.location ILIKE :location', {
                location: `%${location}%`,
            });
        }

        const [data, total] = await queryBuilder
            .orderBy('equipment.name', 'ASC')
            .skip((page - 1) * limit)
            .take(limit)
            .getManyAndCount();

        return { data, total, page, limit };
    }

    async findOne(id: string): Promise<Equipment> {
        const equipment = await this.equipmentRepository.findOne({
            where: { id },
            relations: ['maintenanceRecords'],
        });

        if (!equipment) {
            throw new NotFoundException(`Equipment with ID ${id} not found`);
        }

        return equipment;
    }

    async findBySerialNumber(serialNumber: string): Promise<Equipment> {
        const equipment = await this.equipmentRepository.findOne({
            where: { serialNumber },
            relations: ['maintenanceRecords'],
        });

        if (!equipment) {
            throw new NotFoundException(`Equipment with serial number ${serialNumber} not found`);
        }

        return equipment;
    }

    async update(id: string, updateEquipmentData: UpdateEquipmentDto): Promise<Equipment> {
        const equipment = await this.findOne(id);

        // Check serial number uniqueness if being updated
        if (updateEquipmentData.serialNumber && updateEquipmentData.serialNumber !== equipment.serialNumber) {
            const existingEquipment = await this.equipmentRepository.findOne({
                where: { serialNumber: updateEquipmentData.serialNumber },
            });

            if (existingEquipment) {
                throw new ConflictException('Equipment with this serial number already exists');
            }
        }

        // Transform date strings to Date objects
        const equipmentData = {
            ...updateEquipmentData,
            purchaseDate: updateEquipmentData.purchaseDate ? new Date(updateEquipmentData.purchaseDate) : undefined,
            warrantyExpiry: updateEquipmentData.warrantyExpiry ? new Date(updateEquipmentData.warrantyExpiry) : undefined,
            insuranceExpiry: updateEquipmentData.insuranceExpiry ? new Date(updateEquipmentData.insuranceExpiry) : undefined,
            lastServiceDate: updateEquipmentData.lastServiceDate ? new Date(updateEquipmentData.lastServiceDate) : undefined,
            nextServiceDue: updateEquipmentData.nextServiceDue ? new Date(updateEquipmentData.nextServiceDue) : undefined,
        };

        Object.assign(equipment, equipmentData);
        return this.equipmentRepository.save(equipment);
    }

    async updateOperatingHours(id: string, hours: number): Promise<Equipment> {
        const equipment = await this.findOne(id);
        equipment.operatingHours = hours;

        // Check if service is due based on operating hours
        if (equipment.serviceIntervalHours && equipment.lastServiceDate) {
            const hoursSinceService = hours - (equipment.operatingHours || 0);
            if (hoursSinceService >= equipment.serviceIntervalHours) {
                // Calculate next service due date (approximate)
                const nextServiceDate = new Date();
                nextServiceDate.setDate(nextServiceDate.getDate() + 30); // Default 30 days
                equipment.nextServiceDue = nextServiceDate;
            }
        }

        return this.equipmentRepository.save(equipment);
    }

    async remove(id: string): Promise<void> {
        const equipment = await this.findOne(id);
        await this.equipmentRepository.remove(equipment);
    }

    async findByType(type: EquipmentType): Promise<Equipment[]> {
        return this.equipmentRepository.find({
            where: { type },
            relations: ['maintenanceRecords'],
            order: { name: 'ASC' },
        });
    }

    async findByStatus(status: EquipmentStatus): Promise<Equipment[]> {
        return this.equipmentRepository.find({
            where: { status },
            relations: ['maintenanceRecords'],
            order: { name: 'ASC' },
        });
    }

    async findServiceDue(): Promise<Equipment[]> {
        const today = new Date();
        return this.equipmentRepository.createQueryBuilder('equipment')
            .leftJoinAndSelect('equipment.maintenanceRecords', 'maintenanceRecords')
            .where('equipment.nextServiceDue <= :today', { today })
            .andWhere('equipment.status = :status', { status: EquipmentStatus.ACTIVE })
            .orderBy('equipment.nextServiceDue', 'ASC')
            .getMany();
    }

    async getEquipmentStats(): Promise<{
        total: number;
        active: number;
        maintenance: number;
        retired: number;
        serviceDue: number;
        totalValue: number;
        averageAge: number;
    }> {
        const [
            total,
            active,
            maintenance,
            retired,
            serviceDue,
            equipment,
        ] = await Promise.all([
            this.equipmentRepository.count(),
            this.equipmentRepository.count({ where: { status: EquipmentStatus.ACTIVE } }),
            this.equipmentRepository.count({ where: { status: EquipmentStatus.MAINTENANCE } }),
            this.equipmentRepository.count({ where: { status: EquipmentStatus.RETIRED } }),
            this.findServiceDue().then(items => items.length),
            this.equipmentRepository.find(),
        ]);

        const totalValue = equipment.reduce((sum, item) => sum + (item.currentValue || item.purchasePrice || 0), 0);
        const averageAge = equipment.length > 0
            ? equipment.reduce((sum, item) => sum + item.age, 0) / equipment.length
            : 0;

        return {
            total,
            active,
            maintenance,
            retired,
            serviceDue,
            totalValue: Math.round(totalValue * 100) / 100,
            averageAge: Math.round(averageAge * 100) / 100,
        };
    }
}