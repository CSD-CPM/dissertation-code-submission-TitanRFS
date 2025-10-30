import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Livestock } from '../entities/livestock.entity';
import { MilkProduction } from '../entities/milk-production.entity';
import { FeedRation } from '../entities/feed-ration.entity';
import { FeedingEvent } from '../entities/feeding-event.entity';
import { FeedingSchedule } from '../entities/feeding-schedule.entity';
import { LivestockGroup } from '../entities/livestock-group.entity';
import { LivestockGroupMember } from '../entities/livestock-group-member.entity';
import { GroupMilkProduction } from '../entities/group-milk-production.entity';
import { LivestockService } from '../services/livestock.service';
import { LivestockController } from '../controllers/livestock.controller';

@Module({
    imports: [TypeOrmModule.forFeature([Livestock, MilkProduction, FeedRation, FeedingEvent, FeedingSchedule, LivestockGroup, LivestockGroupMember, GroupMilkProduction])],
    controllers: [LivestockController],
    providers: [LivestockService],
    exports: [LivestockService],
})
export class LivestockModule { }


