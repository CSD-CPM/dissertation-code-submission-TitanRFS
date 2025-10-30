import { DataSource } from 'typeorm';
import { Field } from '../entities/field.entity';
import { Crop } from '../entities/crop.entity';
import { Variety } from '../entities/variety.entity';
import { CropSchedule } from '../entities/crop-schedule.entity';
import { Operation } from '../entities/operation.entity';
import { Attachment } from '../entities/attachment.entity';

export const databaseConfig = {
    type: 'postgres' as const,
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    username: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || 'password',
    database: process.env.DB_NAME || 'field_crop_service',
    entities: [Field, Crop, Variety, CropSchedule, Operation, Attachment],
    // Disable migrations for now to avoid compilation issues
    migrations: [],
    migrationsRun: false,
    synchronize: process.env.DB_SYNCHRONIZE === 'true',
    logging: process.env.DB_LOGGING === 'true',
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
};

export const AppDataSource = new DataSource(databaseConfig);