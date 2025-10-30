import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    OneToMany,
    Index,
} from 'typeorm';
import { FeedingEvent } from './feeding-event.entity';

@Entity('feed_rations')
@Index(['name'], { unique: true })
export class FeedRation {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ length: 150 })
    name: string;

    @Column('text', { nullable: true })
    description?: string;

    // Total dry matter percentage
    @Column('decimal', { precision: 5, scale: 2, nullable: true })
    dryMatterPercent?: number;

    // JSON of ingredient lines: [{ itemId, name, percentage }]
    @Column('jsonb', { default: [] })
    ingredients: Array<{ itemId?: string; name: string; percentage: number }>;

    @Column('decimal', { precision: 10, scale: 3, nullable: true })
    targetKgPerHeadPerDay?: number;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;

    @OneToMany(() => FeedingEvent, (event) => event.ration)
    feedingEvents: FeedingEvent[];
}


