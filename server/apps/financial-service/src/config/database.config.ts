import { DataSource } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { Account } from '../entities/account.entity';
import { Category } from '../entities/category.entity';
import { Transaction } from '../entities/transaction.entity';

export const createDatabaseConfig = (configService: ConfigService) => ({
    type: 'postgres' as const,
    host: configService.get('DB_HOST', 'localhost'),
    port: configService.get('DB_PORT', 5432),
    username: configService.get('DB_USERNAME', 'postgres'),
    password: configService.get('DB_PASSWORD', 'password'),
    database: configService.get('DB_NAME', 'financial_service'),
    entities: [Account, Category, Transaction],
    migrations: ['dist/migrations/*.js'],
    synchronize: configService.get('DB_SYNCHRONIZE', 'false') === 'true',
    logging: configService.get('DB_LOGGING', 'false') === 'true',
    ssl: configService.get('DB_SSL', 'false') === 'true',
});

// For TypeORM CLI
export default new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    username: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || 'password',
    database: process.env.DB_NAME || 'financial_service',
    entities: ['src/entities/*.entity.ts'],
    migrations: ['src/migrations/*.ts'],
    synchronize: false,
    logging: process.env.DB_LOGGING === 'true',
    ssl: process.env.DB_SSL === 'true',
});