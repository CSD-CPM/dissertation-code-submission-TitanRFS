import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { HttpModule } from '@nestjs/axios';

import { LocationLinkService } from '../services/location-link.service';
import { LocationLinkAutoGeneratorService } from '../services/location-link-auto-generator.service';
import { LocationLinkController } from '../controllers/location-link.controller';
import { LocationLink, LocationLinkSchema } from '../schemas/location-link.mongoose.schema';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: LocationLink.name, schema: LocationLinkSchema },
        ]),
        HttpModule.register({
            timeout: 5000,
            maxRedirects: 5,
        }),
    ],
    controllers: [LocationLinkController],
    providers: [LocationLinkService, LocationLinkAutoGeneratorService],
    exports: [LocationLinkService, LocationLinkAutoGeneratorService],
})
export class LocationLinkModule { }