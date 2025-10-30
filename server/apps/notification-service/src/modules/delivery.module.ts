import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Notification, NotificationSchema } from '../entities/notification.entity';
import { Template, TemplateSchema } from '../entities/template.entity';
import { Subscription, SubscriptionSchema } from '../entities/subscription.entity';
import { NotificationDeliveryService } from '../services/notification-delivery.service';
import { DeliveryController } from '../controllers/delivery.controller';
import { TemplateModule } from './template.module';
import { SMTPEmailProvider } from '../providers/email/smtp-email.provider';
import { ConsoleSMSProvider } from '../providers/sms/console-sms.provider';
import { TwilioSMSProvider } from '../providers/sms/twilio-sms.provider';
import { SMS_PROVIDER } from '../providers/sms/sms-provider.token';
import { ConsolePushProvider } from '../providers/push/console-push.provider';
import { DatabaseInAppProvider } from '../providers/in-app/database-in-app.provider';
import { ISMSProvider, NotificationProviderInterface } from '../providers/interfaces/notification-provider.interface';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: Notification.name, schema: NotificationSchema },
            { name: Template.name, schema: TemplateSchema },
            { name: Subscription.name, schema: SubscriptionSchema },
        ]),
        TemplateModule,
    ],
    controllers: [DeliveryController],
    providers: [
        NotificationDeliveryService,
        SMTPEmailProvider,
        ConsoleSMSProvider,
        TwilioSMSProvider,
        {
            provide: SMS_PROVIDER,
            useFactory: (
                twilioProvider: TwilioSMSProvider,
                consoleProvider: ConsoleSMSProvider,
            ): NotificationProviderInterface & ISMSProvider =>
                (twilioProvider.isConfigured() ? twilioProvider : consoleProvider),
            inject: [TwilioSMSProvider, ConsoleSMSProvider],
        },
        ConsolePushProvider,
        DatabaseInAppProvider,
    ],
    exports: [NotificationDeliveryService],
})
export class DeliveryModule { }
