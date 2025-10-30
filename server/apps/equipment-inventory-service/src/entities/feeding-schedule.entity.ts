import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    Index,
    ManyToOne,
    JoinColumn,
} from 'typeorm';
import { LivestockGroup } from './livestock-group.entity';

@Entity('feeding_schedules')
@Index(['name'], { unique: true })
export class FeedingSchedule {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ length: 150 })
    name: string;

    @Column('text', { nullable: true })
    description?: string;

    // Times of day to feed, e.g., ['06:00', '14:00', '20:00']
    @Column('jsonb', { default: [] })
    feedTimes: string[];

    // Default ration to use (optional)
    @Column({ nullable: true })
    rationId?: string;

    // Target kg per head per feeding event
    @Column('decimal', { precision: 10, scale: 3, nullable: true })
    targetKgPerFeeding?: number;

    // Optional days of week e.g., ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
    @Column('jsonb', { default: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'] })
    daysOfWeek: string[];

    // Optional group association
    @Column({ nullable: true })
    groupId?: string;

    @ManyToOne(() => LivestockGroup, { nullable: true })
    @JoinColumn({ name: 'groupId' })
    group?: LivestockGroup;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}


