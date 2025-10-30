import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HttpModule } from '@nestjs/axios';
import { databaseConfig } from './config/database.config';

// Middleware
import { UserContextMiddleware } from './middleware/user-context.middleware';

// Entities
import { Field } from './entities/field.entity';
import { Crop } from './entities/crop.entity';
import { Variety } from './entities/variety.entity';
import { CropSchedule } from './entities/crop-schedule.entity';
import { Operation } from './entities/operation.entity';
import { Attachment } from './entities/attachment.entity';

// Controllers
import { HealthController } from './controllers/health.controller';
import { FieldController } from './controllers/field.controller';
import { CropController } from './controllers/crop.controller';
import { VarietyController } from './controllers/variety.controller';
import { CropScheduleController } from './controllers/crop-schedule.controller';
import { OperationController } from './controllers/operation.controller';
import { AttachmentController } from './controllers/attachment.controller';

// Services
import { FieldService } from './services/field.service';
import { CropService } from './services/crop.service';
import { VarietyService } from './services/variety.service';
import { CropScheduleService } from './services/crop-schedule.service';
import { OperationService } from './services/operation.service';
import { AttachmentService } from './services/attachment.service';
import { WeatherIntegrationService } from './services/weather-integration.service';

@Module({
    imports: [
        TypeOrmModule.forRoot(databaseConfig),
        TypeOrmModule.forFeature([
            Field,
            Crop,
            Variety,
            CropSchedule,
            Operation,
            Attachment,
        ]),
        HttpModule.register({
            timeout: 5000,
            maxRedirects: 5,
        }),
    ],
    controllers: [
        HealthController,
        FieldController,
        CropController,
        VarietyController,
        CropScheduleController,
        OperationController,
        AttachmentController,
    ],
    providers: [
        FieldService,
        CropService,
        VarietyService,
        CropScheduleService,
        OperationService,
        AttachmentService,
        WeatherIntegrationService,
    ],
})
export class AppModule implements NestModule {
    configure(consumer: MiddlewareConsumer) {
        consumer
            .apply(UserContextMiddleware)
            .forRoutes('*');
    }
}