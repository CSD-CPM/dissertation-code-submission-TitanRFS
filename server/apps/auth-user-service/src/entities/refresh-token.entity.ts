import { Entity, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { TenantEntity } from './base.entity';
import { User } from './user.entity';

@Entity('refresh_tokens')
@Index(['token'], { unique: true })
export class RefreshToken extends TenantEntity {
  @Column('uuid')
  userId: string;

  @Column({ type: 'varchar', length: 500 })
  token: string;

  @Column({ type: 'timestamp with time zone' })
  expiresAt: Date;

  @Column({ type: 'boolean', default: false })
  isRevoked: boolean;

  @Column({ type: 'timestamp with time zone', nullable: true })
  revokedAt?: Date;

  @Column({ type: 'uuid', nullable: true })
  revokedBy?: string;

  // Relationships
  @ManyToOne(() => User, (user) => user.refreshTokens, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  // Helper methods
  get isExpired(): boolean {
    return this.expiresAt < new Date();
  }

  get isValid(): boolean {
    return !this.isRevoked && !this.isExpired;
  }
}