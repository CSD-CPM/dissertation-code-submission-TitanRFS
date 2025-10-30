import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    ManyToOne,
    JoinColumn,
    Index,
    Unique,
} from 'typeorm';
import { LivestockGroup } from './livestock-group.entity';
import { Livestock } from './livestock.entity';

@Entity('livestock_group_members')
@Unique(['groupId', 'livestockId'])
@Index(['groupId'])
@Index(['livestockId'])
export class LivestockGroupMember {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column('uuid')
    groupId: string;

    @Column('uuid')
    livestockId: string;

    @ManyToOne(() => LivestockGroup, (g) => g.members, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'groupId' })
    group: LivestockGroup;

    @ManyToOne(() => Livestock, (l) => l.id, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'livestockId' })
    livestock: Livestock;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}


