import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    ManyToOne,
    JoinColumn,
    Index,
} from 'typeorm';
import { Livestock } from './livestock.entity';
import { FeedRation } from './feed-ration.entity';

@Entity('feeding_events')
@Index(['livestockId'])
@Index(['dateTime'])
export class FeedingEvent {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column('uuid')
    livestockId: string;

    @ManyToOne(() => Livestock, (l) => l.id, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'livestockId' })
    livestock: Livestock;

    @Column('uuid', { nullable: true })
    rationId?: string;

    @ManyToOne(() => FeedRation, (r) => r.feedingEvents, { nullable: true, onDelete: 'SET NULL' })
    @JoinColumn({ name: 'rationId' })
    ration?: FeedRation;

    @Column('timestamp with time zone')
    dateTime: Date;

    // Total weight of feed provided to this animal in kg (as fed)
    @Column('decimal', { precision: 10, scale: 3 })
    quantityKg: number;

    @Column('text', { nullable: true })
    notes?: string;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}


