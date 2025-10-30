import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Template, TemplateSchema } from '../entities/template.entity';
import { TemplateService } from '../services/template.service';
import { TemplateSeedService } from '../services/template-seed.service';
import { TemplateController } from '../controllers/template.controller';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: Template.name, schema: TemplateSchema },
        ]),
    ],
    controllers: [TemplateController],
    providers: [TemplateService, TemplateSeedService],
    exports: [TemplateService],
})
export class TemplateModule { }