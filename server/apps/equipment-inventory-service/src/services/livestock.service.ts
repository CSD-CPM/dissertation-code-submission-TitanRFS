import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Livestock } from '../entities/livestock.entity';
import { MilkProduction } from '../entities/milk-production.entity';
import { FeedRation } from '../entities/feed-ration.entity';
import { FeedingEvent } from '../entities/feeding-event.entity';
import { LivestockGroup } from '../entities/livestock-group.entity';
import { LivestockGroupMember } from '../entities/livestock-group-member.entity';
import { GroupMilkProduction } from '../entities/group-milk-production.entity';
import { FeedingSchedule } from '../entities/feeding-schedule.entity';
import { CreateLivestock, UpdateLivestock, BulkCreateLivestock } from '../schemas/livestock.schema';
import { CreateMilkProduction, UpdateMilkProduction } from '../schemas/milk-production.schema';

@Injectable()
export class LivestockService {
    constructor(
        @InjectRepository(Livestock)
        private readonly livestockRepository: Repository<Livestock>,
        @InjectRepository(MilkProduction)
        private readonly milkRepository: Repository<MilkProduction>,
        @InjectRepository(FeedRation)
        private readonly rationRepository: Repository<FeedRation>,
        @InjectRepository(FeedingEvent)
        private readonly feedingRepository: Repository<FeedingEvent>,
        @InjectRepository(FeedingSchedule)
        private readonly scheduleRepository: Repository<FeedingSchedule>,
        @InjectRepository(LivestockGroup)
        private readonly groupRepository: Repository<LivestockGroup>,
        @InjectRepository(LivestockGroupMember)
        private readonly groupMemberRepository: Repository<LivestockGroupMember>,
        @InjectRepository(GroupMilkProduction)
        private readonly groupMilkRepository: Repository<GroupMilkProduction>,
    ) {}

    async create(data: CreateLivestock): Promise<Livestock> {
        const entity = this.livestockRepository.create(data);
        return this.livestockRepository.save(entity);
    }

    async findAll(
        page: number = 1,
        limit: number = 10,
        species?: string,
        status?: string,
        location?: string,
    ): Promise<{ data: Livestock[]; total: number; page: number; limit: number }> {
        const qb = this.livestockRepository.createQueryBuilder('l');

        if (species) qb.andWhere('l.species = :species', { species });
        if (status) qb.andWhere('l.status = :status', { status });
        if (location) qb.andWhere('l.location ILIKE :location', { location: `%${location}%` });

        const [data, total] = await qb
            .orderBy('l.tagId', 'ASC')
            .skip((page - 1) * limit)
            .take(limit)
            .getManyAndCount();

        return { data, total, page, limit };
    }

    async findOne(id: string): Promise<Livestock> {
        const entity = await this.livestockRepository.findOne({ where: { id } });
        if (!entity) throw new NotFoundException(`Livestock ${id} not found`);
        return entity;
    }

    async update(id: string, data: UpdateLivestock): Promise<Livestock> {
        const entity = await this.findOne(id);
        Object.assign(entity, data);
        return this.livestockRepository.save(entity);
    }

    async remove(id: string): Promise<void> {
        const entity = await this.findOne(id);
        await this.livestockRepository.remove(entity);
    }

    // Milk production APIs
    async recordMilkProduction(data: CreateMilkProduction): Promise<MilkProduction> {
        // Ensure livestock exists
        await this.findOne(data.livestockId);
        const record = this.milkRepository.create(data);
        return this.milkRepository.save(record);
    }

    async updateMilkProduction(id: string, data: UpdateMilkProduction): Promise<MilkProduction> {
        const existing = await this.milkRepository.findOne({ where: { id } });
        if (!existing) throw new NotFoundException(`Milk production ${id} not found`);
        Object.assign(existing, data);
        return this.milkRepository.save(existing);
    }

    async deleteMilkProduction(id: string): Promise<void> {
        const existing = await this.milkRepository.findOne({ where: { id } });
        if (!existing) return; // idempotent
        await this.milkRepository.remove(existing);
    }

    async listMilkProduction(
        livestockId?: string,
        page: number = 1,
        limit: number = 10,
        fromDate?: Date,
        toDate?: Date,
    ): Promise<{ data: MilkProduction[]; total: number; page: number; limit: number }> {
        const qb = this.milkRepository
            .createQueryBuilder('m')
            .leftJoinAndSelect('m.livestock', 'l');

        if (livestockId) qb.andWhere('m.livestockId = :livestockId', { livestockId });
        if (fromDate) qb.andWhere('m.date >= :fromDate', { fromDate });
        if (toDate) qb.andWhere('m.date <= :toDate', { toDate });

        const [data, total] = await qb
            .orderBy('m.date', 'DESC')
            .skip((page - 1) * limit)
            .take(limit)
            .getManyAndCount();

        return { data, total, page, limit };
    }

    async getMilkProductionStats(
        livestockId: string,
        days: number = 30,
    ): Promise<{ totalLiters: number; avgPerDay: number; records: number }>
    {
        const toDate = new Date();
        const fromDate = new Date();
        fromDate.setDate(toDate.getDate() - days);

        const { data } = await this.listMilkProduction(livestockId, 1, 10000, fromDate, toDate);
        const totalLiters = data.reduce((sum, r) => sum + Number(r.quantityLiters || 0), 0);
        const avgPerDay = days > 0 ? totalLiters / days : totalLiters;
        return { totalLiters: Math.round(totalLiters * 1000) / 1000, avgPerDay: Math.round(avgPerDay * 1000) / 1000, records: data.length };
    }

    async bulkCreate(data: BulkCreateLivestock): Promise<Livestock[]> {
        const created: Livestock[] = [];
        const { count, tagPrefix, startNumber, zeroPad, defaults } = data;
        for (let i = 0; i < count; i++) {
            const tagNumber = String(startNumber + i).padStart(zeroPad, '0');
            const tagId = `${tagPrefix}${tagNumber}`;
            const entity = this.livestockRepository.create({ ...defaults, tagId });
            created.push(entity);
        }
        return this.livestockRepository.save(created);
    }

    async cullOne(id: string, reason?: string, date?: Date): Promise<Livestock> {
        const entity = await this.findOne(id);
        entity.status = 'culled' as any;
        entity.culledAt = date ?? new Date();
        entity.culledReason = reason;
        return this.livestockRepository.save(entity);
    }

    async cullMany(ids: string[], reason?: string, date?: Date): Promise<Livestock[]> {
        const toUpdate = await this.livestockRepository.findByIds(ids);
        const when = date ?? new Date();
        for (const e of toUpdate) {
            e.status = 'culled' as any;
            e.culledAt = when;
            e.culledReason = reason;
        }
        return this.livestockRepository.save(toUpdate);
    }

    // Feed rations
    async createRation(data: import('../schemas/feed.schema').CreateFeedRation): Promise<FeedRation> {
        const entity = this.rationRepository.create(data);
        return this.rationRepository.save(entity);
    }

    async listRations(): Promise<FeedRation[]> {
        return this.rationRepository.find({ order: { name: 'ASC' } });
    }

    async updateRation(id: string, data: import('../schemas/feed.schema').UpdateFeedRation): Promise<FeedRation> {
        const entity = await this.rationRepository.findOne({ where: { id } });
        if (!entity) throw new NotFoundException(`Ration ${id} not found`);
        Object.assign(entity, data);
        return this.rationRepository.save(entity);
    }

    async deleteRation(id: string): Promise<void> {
        const entity = await this.rationRepository.findOne({ where: { id } });
        if (!entity) return;
        await this.rationRepository.remove(entity);
    }

    // Feeding events
    async recordFeeding(data: import('../schemas/feed.schema').CreateFeedingEvent): Promise<FeedingEvent> {
        await this.findOne(data.livestockId);
        const entity = this.feedingRepository.create(data);
        return this.feedingRepository.save(entity);
    }

    async listFeeding(
        livestockId: string,
        page: number = 1,
        limit: number = 10,
        fromDate?: Date,
        toDate?: Date,
    ): Promise<{ data: FeedingEvent[]; total: number; page: number; limit: number }>
    {
        const qb = this.feedingRepository
            .createQueryBuilder('f')
            .leftJoinAndSelect('f.ration', 'r')
            .where('f.livestockId = :livestockId', { livestockId });

        if (fromDate) qb.andWhere('f.dateTime >= :fromDate', { fromDate });
        if (toDate) qb.andWhere('f.dateTime <= :toDate', { toDate });

        const [data, total] = await qb
            .orderBy('f.dateTime', 'DESC')
            .skip((page - 1) * limit)
            .take(limit)
            .getManyAndCount();

        return { data, total, page, limit };
    }

    async updateFeeding(id: string, data: import('../schemas/feed.schema').UpdateFeedingEvent): Promise<FeedingEvent> {
        const existing = await this.feedingRepository.findOne({ where: { id } });
        if (!existing) throw new NotFoundException(`Feeding event ${id} not found`);
        Object.assign(existing, data);
        return this.feedingRepository.save(existing);
    }

    async deleteFeeding(id: string): Promise<void> {
        const existing = await this.feedingRepository.findOne({ where: { id } });
        if (!existing) return;
        await this.feedingRepository.remove(existing);
    }

    // Feeding schedules
    async createFeedingSchedule(data: import('../schemas/feeding-schedule.schema').CreateFeedingSchedule): Promise<FeedingSchedule> {
        const entity = this.scheduleRepository.create(data);
        return this.scheduleRepository.save(entity);
    }

    async listFeedingSchedules(): Promise<FeedingSchedule[]> {
        return this.scheduleRepository.find({ 
            relations: ['group'],
            order: { name: 'ASC' } 
        });
    }

    async updateFeedingSchedule(id: string, data: import('../schemas/feeding-schedule.schema').UpdateFeedingSchedule): Promise<FeedingSchedule> {
        const entity = await this.scheduleRepository.findOne({ where: { id } });
        if (!entity) throw new NotFoundException(`Feeding schedule ${id} not found`);
        Object.assign(entity, data);
        return this.scheduleRepository.save(entity);
    }

    async deleteFeedingSchedule(id: string): Promise<void> {
        const entity = await this.scheduleRepository.findOne({ where: { id } });
        if (!entity) return;
        await this.scheduleRepository.remove(entity);
    }

    // Groups
    async createGroup(data: import('../schemas/group.schema').CreateLivestockGroup): Promise<LivestockGroup> {
        const entity = this.groupRepository.create(data);
        return this.groupRepository.save(entity);
    }

    async listGroups(): Promise<LivestockGroup[]> {
        return this.groupRepository.find({ order: { name: 'ASC' } });
    }

    async updateGroup(id: string, data: import('../schemas/group.schema').UpdateLivestockGroup): Promise<LivestockGroup> {
        const entity = await this.groupRepository.findOne({ where: { id } });
        if (!entity) throw new NotFoundException(`Group ${id} not found`);
        Object.assign(entity, data);
        return this.groupRepository.save(entity);
    }

    async deleteGroup(id: string): Promise<void> {
        const entity = await this.groupRepository.findOne({ where: { id } });
        if (!entity) return;
        await this.groupRepository.remove(entity);
    }

    async updateGroupMembers(groupId: string, data: import('../schemas/group.schema').GroupMemberUpdate): Promise<{ added: number; removed: number }>
    {
        const group = await this.groupRepository.findOne({ where: { id: groupId } });
        if (!group) throw new NotFoundException(`Group ${groupId} not found`);

        let added = 0, removed = 0;
        if (data.addIds?.length) {
            const toAdd = data.addIds.map(livestockId => this.groupMemberRepository.create({ groupId, livestockId }));
            await this.groupMemberRepository.save(toAdd);
            added = toAdd.length;
        }
        if (data.removeIds?.length) {
            await this.groupMemberRepository.delete(data.removeIds.map(id => ({ groupId, livestockId: id })) as any);
            removed = data.removeIds.length;
        }
        return { added, removed };
    }

    async recordGroupMilk(data: import('../schemas/group.schema').CreateGroupMilk): Promise<GroupMilkProduction> {
        const entity = this.groupMilkRepository.create(data);
        return this.groupMilkRepository.save(entity);
    }

    async listGroupMilk(groupId: string, page: number = 1, limit: number = 20) {
        const [data, total] = await this.groupMilkRepository.createQueryBuilder('g')
            .where('g.groupId = :groupId', { groupId })
            .orderBy('g.date', 'DESC')
            .skip((page - 1) * limit)
            .take(limit)
            .getManyAndCount();
        return { data, total, page, limit };
    }
}


