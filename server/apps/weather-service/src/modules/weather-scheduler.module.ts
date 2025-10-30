import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { HttpModule } from '@nestjs/axios';
import { WeatherSchedulerService } from '../services/weather-scheduler.service';
import { WeatherSchedulerController } from '../controllers/weather-scheduler.controller';
import { WeatherDataModule } from './weather-data.module';
import { LocationLinkModule } from './location-link.module';
import { WeatherModule } from './weather.module';

@Module({
    imports: [
        ScheduleModule.forRoot(),
        HttpModule.register({
            timeout: 10000,
            maxRedirects: 3,
        }),
        WeatherDataModule,
        LocationLinkModule,
        WeatherModule,
    ],
    controllers: [WeatherSchedulerController],
    providers: [WeatherSchedulerService],
    exports: [WeatherSchedulerService],
})
export class WeatherSchedulerModule { }