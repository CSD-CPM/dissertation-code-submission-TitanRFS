import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { HttpModule } from '@nestjs/axios';

import { WeatherRecordService } from '../services/weather-record.service';
import { WeatherProviderService } from '../services/weather-provider.service';
import { FieldNotificationService } from '../services/field-notification.service';
import { WeatherController } from '../controllers/weather.controller';
import { WeatherRecord, WeatherRecordSchema } from '../schemas/weather-record.mongoose.schema';
import { LocationLink, LocationLinkSchema } from '../schemas/location-link.mongoose.schema';
import { LocationLinkModule } from './location-link.module';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: WeatherRecord.name, schema: WeatherRecordSchema },
            { name: LocationLink.name, schema: LocationLinkSchema },
        ]),
        HttpModule.register({
            timeout: 10000,
            maxRedirects: 3,
        }),

        LocationLinkModule,
    ],
    controllers: [WeatherController],
    providers: [WeatherRecordService, WeatherProviderService, FieldNotificationService],
    exports: [WeatherRecordService, WeatherProviderService, FieldNotificationService],
})
export class WeatherModule { }