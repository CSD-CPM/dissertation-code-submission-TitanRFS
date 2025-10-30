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
import { LivestockGroup } from './livestock-group.entity';

@Entity('group_milk_productions')
@Index(['groupId'])
@Index(['date'])
export class GroupMilkProduction {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column('uuid')
    groupId: string;

    @ManyToOne(() => LivestockGroup, (g) => g.milkProductions, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'groupId' })
    group: LivestockGroup;

    @Column('date')
    date: Date;

    @Column('decimal', { precision: 12, scale: 3 })
    totalLiters: number;

    @Column('text', { nullable: true })
    notes?: string;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}


