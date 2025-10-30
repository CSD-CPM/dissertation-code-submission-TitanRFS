import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    ManyToOne,
    JoinColumn,
    Index,
    BeforeInsert,
} from 'typeorm';
import { Livestock } from './livestock.entity';

@Entity('milk_productions')
@Index(['livestockId'])
@Index(['date'])
export class MilkProduction {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column('uuid')
    livestockId: string;

    @ManyToOne(() => Livestock, (livestock) => livestock.milkProductions, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'livestockId' })
    livestock: Livestock;

    @Column('date')
    date: Date;

    @Column('decimal', { precision: 10, scale: 3 })
    quantityLiters: number;

    @Column({ length: 20, nullable: true })
    session?: 'morning' | 'evening' | 'noon' | 'other';

    @Column('decimal', { precision: 10, scale: 2, nullable: true })
    fatPercentage?: number;

    @Column('decimal', { precision: 10, scale: 2, nullable: true })
    proteinPercentage?: number;

    @Column('text', { nullable: true })
    notes?: string;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;

    @BeforeInsert()
    normalizeDate() {
        // Ensure date has no time component
        if (this.date) {
            const d = new Date(this.date);
            this.date = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
        }
    }
}


