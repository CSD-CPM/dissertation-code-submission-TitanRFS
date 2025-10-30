import { Module, OnModuleInit, Inject } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { MessagingService } from '../services/messaging.service';
import { MessagingController } from '../controllers/messaging.controller';
import { TemplateModule } from './template.module';
import { SubscriptionModule } from './subscription.module';
import { Notification, NotificationSchema } from '../entities/notification.entity';

// Import all providers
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
        ]),
        TemplateModule,
        SubscriptionModule,
    ],
    controllers: [MessagingController],
    providers: [
        MessagingService,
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
    exports: [MessagingService],
})
export class MessagingModule implements OnModuleInit {
    constructor(
        private messagingService: MessagingService,
        private emailProvider: SMTPEmailProvider,
        @Inject(SMS_PROVIDER) private smsProvider: NotificationProviderInterface & ISMSProvider,
        private pushProvider: ConsolePushProvider,
        private inAppProvider: DatabaseInAppProvider,
    ) { }

    onModuleInit() {
        // Register all providers with the messaging service
        this.messagingService.registerProvider('email', this.emailProvider);
        this.messagingService.registerProvider('sms', this.smsProvider);
        this.messagingService.registerProvider('push', this.pushProvider);
        this.messagingService.registerProvider('in-app', this.inAppProvider);
    }
}
