import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { MongooseModule } from '@nestjs/mongoose';

import { FieldNotificationService } from '../services/field-notification.service';
import { FieldNotificationController } from '../controllers/field-notification.controller';
import { LocationLinkModule } from './location-link.module';
import { WeatherModule } from './weather.module';
import { LocationLink, LocationLinkSchema } from '../schemas/location-link.mongoose.schema';

@Module({
    imports: [
        HttpModule.register({
            timeout: 10000,
            maxRedirects: 3,
        }),
        MongooseModule.forFeature([
            { name: LocationLink.name, schema: LocationLinkSchema },
        ]),
        LocationLinkModule,
        WeatherModule,
    ],
    controllers: [FieldNotificationController],
    providers: [FieldNotificationService],
    exports: [FieldNotificationService],
})
export class FieldNotificationModule { }