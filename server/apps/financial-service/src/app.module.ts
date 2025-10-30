import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CacheModule } from '@nestjs/cache-manager';

// Entities
import { Account } from './entities/account.entity';
import { Category } from './entities/category.entity';
import { Transaction } from './entities/transaction.entity';

// Services
import { AccountService } from './services/account.service';
import { CategoryService } from './services/category.service';
import { TransactionService } from './services/transaction.service';
import { ReportsService } from './services/reports.service';

// Controllers
import { AccountController } from './controllers/account.controller';
import { CategoryController } from './controllers/category.controller';
import { TransactionController } from './controllers/transaction.controller';
import { HealthController } from './controllers/health.controller';
import { ReportsController } from './controllers/reports.controller';

// Configuration
import { createDatabaseConfig } from './config/database.config';
import { loadAppConfig } from './config/app.config';

@Module({
    imports: [
        // Configuration
        ConfigModule.forRoot({
            isGlobal: true,
            load: [loadAppConfig],
        }),

        // Database
        TypeOrmModule.forRootAsync({
            imports: [ConfigModule],
            useFactory: createDatabaseConfig,
            inject: [ConfigService],
        }),

        // Entities
        TypeOrmModule.forFeature([
            Account,
            Category,
            Transaction,
        ]),

        // Cache
        CacheModule.register({
            isGlobal: true,
            ttl: 300, // 5 minutes
        }),
    ],
    controllers: [
        AccountController,
        CategoryController,
        TransactionController,
        HealthController,
        ReportsController,
    ],
    providers: [
        AccountService,
        CategoryService,
        TransactionService,
        ReportsService,
    ],
})
export class AppModule { }