import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CacheModule } from '@nestjs/cache-manager';
import { HttpModule } from '@nestjs/axios';
import { redisStore } from 'cache-manager-redis-store';

// Configuration
import { createDatabaseConfig } from './config/database.config';
import { loadAppConfig } from './config/app.config';

// Entities
import { Staff } from './entities/staff.entity';
import { Task } from './entities/task.entity';
import { TaskAssignment } from './entities/task-assignment.entity';
import { Shift } from './entities/shift.entity';
import { Timesheet } from './entities/timesheet.entity';
import { Attachment } from './entities/attachment.entity';

// Services
import { StaffService } from './services/staff.service';
import { TaskService } from './services/task.service';
import { TaskAssignmentService } from './services/task-assignment.service';
import { ShiftService } from './services/shift.service';
import { TimesheetService } from './services/timesheet.service';
import { TaskNotificationService } from './services/task-notification.service';

// Controllers
import { StaffController } from './controllers/staff.controller';
import { TaskController } from './controllers/task.controller';
import { ShiftController } from './controllers/shift.controller';
import { TimesheetController } from './controllers/timesheet.controller';

// Middleware
import { AuthMiddleware } from './middleware/auth.middleware';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            load: [loadAppConfig],
        }),
        HttpModule.register({
            timeout: 10000,
            maxRedirects: 5,
        }),
        TypeOrmModule.forRootAsync({
            useFactory: () => ({
                type: 'postgres',
                host: process.env.DB_HOST || 'localhost',
                port: parseInt(process.env.DB_PORT || '5432'),
                username: process.env.DB_USERNAME || 'postgres',
                password: process.env.DB_PASSWORD || 'password',
                database: process.env.DB_NAME || 'task_staff_service',
                entities: [Staff, Task, TaskAssignment, Shift, Timesheet, Attachment],
                synchronize: process.env.DB_SYNCHRONIZE === 'true',
                logging: process.env.DB_LOGGING === 'true',
                retryAttempts: 3,
                retryDelay: 3000,
            }),
        }),
        TypeOrmModule.forFeature([
            Staff,
            Task,
            TaskAssignment,
            Shift,
            Timesheet,
            Attachment,
        ]),
        CacheModule.registerAsync({
            isGlobal: true,
            useFactory: async () => {
                const store = await redisStore({
                    socket: {
                        host: process.env.REDIS_HOST || 'localhost',
                        port: parseInt(process.env.REDIS_PORT || '6379'),
                    },
                    password: process.env.REDIS_PASSWORD,
                    database: parseInt(process.env.REDIS_DB || '0'),
                });

                return {
                    store: store as any,
                    ttl: 300, // 5 minutes default TTL
                };
            },
        }),
    ],
    controllers: [
        StaffController,
        TaskController,
        ShiftController,
        TimesheetController,
    ],
    providers: [
        StaffService,
        TaskService,
        TaskAssignmentService,
        ShiftService,
        TimesheetService,
        TaskNotificationService,
    ],
})
export class AppModule implements NestModule {
    configure(consumer: MiddlewareConsumer) {
        // Apply authentication middleware to all routes
        consumer
            .apply(AuthMiddleware)
            .forRoutes('*');
    }
}