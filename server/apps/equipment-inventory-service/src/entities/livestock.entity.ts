import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    OneToMany,
    ManyToOne,
    JoinColumn,
    Index,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { Supplier } from './supplier.entity';
import { MilkProduction } from './milk-production.entity';

export enum LivestockSpecies {
    CATTLE = 'cattle',
    SHEEP = 'sheep',
    GOAT = 'goat',
    BUFFALO = 'buffalo',
    CAMEL = 'camel',
    PIG = 'pig',
    OTHER = 'other',
}

export enum LivestockSex {
    MALE = 'male',
    FEMALE = 'female',
}

export enum LivestockStatus {
    ACTIVE = 'active',
    SOLD = 'sold',
    DECEASED = 'deceased',
    CULLED = 'culled',
    TRANSFERRED = 'transferred',
}

export enum LivestockAgeCategory {
    KID = 'kid',
    LAMB = 'lamb',
    CALF = 'calf',
    JUVENILE = 'juvenile',
    ADULT = 'adult',
    SENIOR = 'senior',
    OTHER = 'other',
}

@Entity('livestock')
@Index(['species'])
@Index(['status'])
@Index(['sex'])
@Index(['location'])
@Index(['tagId'], { unique: true })
export class Livestock {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'tag_id', length: 100, unique: true })
    tagId: string;

    @Column({ length: 200, nullable: true })
    name?: string;

    @Column({
        type: 'enum',
        enum: LivestockSpecies,
    })
    species: LivestockSpecies;

    @Column({ length: 100, nullable: true })
    breed?: string;

    @Column({
        type: 'enum',
        enum: LivestockSex,
    })
    sex: LivestockSex;

    @Column('date', { nullable: true })
    birthDate?: Date;

    @Column('date', { nullable: true })
    purchaseDate?: Date;

    @Column({
        type: 'enum',
        enum: LivestockStatus,
        default: LivestockStatus.ACTIVE,
    })
    status: LivestockStatus;

    @Column({ length: 200, nullable: true })
    location?: string;

    @Column('decimal', { precision: 10, scale: 2, nullable: true })
    weightKg?: number;

    @Column({
        type: 'enum',
        enum: LivestockAgeCategory,
        nullable: true,
    })
    ageCategory?: LivestockAgeCategory;

    @Column({ nullable: true })
    motherId?: string;

    @Column({ nullable: true })
    fatherId?: string;

    @Column({ nullable: true })
    supplierId?: string;

    @ManyToOne(() => Supplier, (supplier) => supplier.inventoryItems, { nullable: true })
    @JoinColumn({ name: 'supplierId' })
    supplier?: Supplier;

    @Column('text', { nullable: true })
    notes?: string;

    @Column('date', { nullable: true })
    culledAt?: Date;

    @Column('text', { nullable: true })
    culledReason?: string;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;

    @OneToMany(() => MilkProduction, (production) => production.livestock)
    milkProductions: MilkProduction[];

    @ApiProperty({ description: 'Computed property: true if female and active' })
    get isMilkingCandidate(): boolean {
        return this.sex === LivestockSex.FEMALE && this.status === LivestockStatus.ACTIVE;
    }
}


