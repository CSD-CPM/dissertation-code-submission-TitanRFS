import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Supplier, SupplierStatus } from '../entities/supplier.entity';
import { CreateSupplierDto, UpdateSupplierDto } from '../schemas/supplier.schema';

@Injectable()
export class SupplierService {
    constructor(
        @InjectRepository(Supplier)
        private readonly supplierRepository: Repository<Supplier>,
    ) {}

    async create(createSupplierDto: CreateSupplierDto): Promise<Supplier> {
        const supplier = this.supplierRepository.create({
            ...createSupplierDto,
            category: createSupplierDto.category as any,
            status: createSupplierDto.status as any,
        });
        return await this.supplierRepository.save(supplier);
    }

    async findAll(
        page: number = 1,
        limit: number = 10,
        category?: string,
        status?: SupplierStatus,
    ): Promise<{ data: Supplier[]; total: number; page: number; limit: number }> {
        const queryBuilder = this.supplierRepository.createQueryBuilder('supplier');

        if (category) {
            queryBuilder.andWhere('supplier.category = :category', { category });
        }

        if (status) {
            queryBuilder.andWhere('supplier.status = :status', { status });
        }

        queryBuilder
            .orderBy('supplier.name', 'ASC')
            .skip((page - 1) * limit)
            .take(limit);

        const [data, total] = await queryBuilder.getManyAndCount();

        return {
            data,
            total,
            page,
            limit,
        };
    }

    async findOne(id: string): Promise<Supplier> {
        const supplier = await this.supplierRepository.findOne({
            where: { id },
            relations: ['inventoryItems'],
        });

        if (!supplier) {
            throw new NotFoundException(`Supplier with ID ${id} not found`);
        }

        return supplier;
    }

    async update(id: string, updateSupplierDto: UpdateSupplierDto): Promise<Supplier> {
        const supplier = await this.findOne(id);
        
        Object.assign(supplier, {
            ...updateSupplierDto,
            ...(updateSupplierDto.category && { category: updateSupplierDto.category as any }),
            ...(updateSupplierDto.status && { status: updateSupplierDto.status as any }),
        });
        
        return await this.supplierRepository.save(supplier);
    }

    async remove(id: string): Promise<void> {
        const supplier = await this.findOne(id);
        await this.supplierRepository.delete(id);
    }

    async findByCategory(category: string): Promise<Supplier[]> {
        return this.supplierRepository.find({
            where: { category: category as any, status: SupplierStatus.ACTIVE },
            order: { name: 'ASC' },
        });
    }

    async findActive(): Promise<Supplier[]> {
        return this.supplierRepository.find({
            where: { status: SupplierStatus.ACTIVE },
            order: { name: 'ASC' },
        });
    }
}
