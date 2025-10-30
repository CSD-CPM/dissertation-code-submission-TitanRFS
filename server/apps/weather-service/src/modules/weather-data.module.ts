import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { HttpModule } from '@nestjs/axios';

import { WeatherDataService } from '../services/weather-data.service';
import { WeatherDataController } from '../controllers/weather-data.controller';
import { FieldWeatherController } from '../controllers/field-weather.controller';
import { WeatherRecord, WeatherRecordSchema } from '../schemas/weather-record.mongoose.schema';
import { LocationLinkModule } from './location-link.module';
import { WeatherModule } from './weather.module';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: WeatherRecord.name, schema: WeatherRecordSchema },
        ]),
        HttpModule.register({
            timeout: 10000,
            maxRedirects: 3,
        }),

        LocationLinkModule,
        WeatherModule,
    ],
    controllers: [WeatherDataController, FieldWeatherController],
    providers: [WeatherDataService],
    exports: [WeatherDataService],
})
export class WeatherDataModule { }