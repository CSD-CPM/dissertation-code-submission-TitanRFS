import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    OneToMany,
    Index,
} from 'typeorm';
import { LivestockGroupMember } from './livestock-group-member.entity';
import { GroupMilkProduction } from './group-milk-production.entity';

@Entity('livestock_groups')
@Index(['name'], { unique: true })
export class LivestockGroup {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ length: 150 })
    name: string;

    @Column('text', { nullable: true })
    description?: string;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;

    @OneToMany(() => LivestockGroupMember, (m) => m.group)
    members: LivestockGroupMember[];

    @OneToMany(() => GroupMilkProduction, (p) => p.group)
    milkProductions: GroupMilkProduction[];
}


