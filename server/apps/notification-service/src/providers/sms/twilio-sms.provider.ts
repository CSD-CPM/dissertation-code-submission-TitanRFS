import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Twilio } from 'twilio';
import {
    ISMSProvider,
    SMSMessage,
    NotificationResult,
    NotificationProviderInterface,
    NotificationMessage,
} from '../interfaces/notification-provider.interface';

type TwilioClient = Twilio;

@Injectable()
export class TwilioSMSProvider implements ISMSProvider, NotificationProviderInterface {
    private readonly logger = new Logger(TwilioSMSProvider.name);
    private client: TwilioClient | null = null;
    private fromNumber: string | null = null;

    constructor(private readonly configService: ConfigService) {
        this.initializeClient();
    }

    private initializeClient(): void {
        const accountSid = this.configService.get<string>('TWILIO_ACCOUNT_SID');
        const authToken = this.configService.get<string>('TWILIO_AUTH_TOKEN');
        const fromNumber = this.configService.get<string>('TWILIO_SMS_FROM');

        if (accountSid && authToken && fromNumber) {
            this.client = new Twilio(accountSid, authToken);
            this.fromNumber = fromNumber;
            this.logger.log('Twilio SMS provider configured successfully');
        } else {
            this.logger.warn('Twilio SMS configuration incomplete, falling back to console provider');
        }
    }

    isConfigured(): boolean {
        return !!(this.client && this.fromNumber);
    }

    async sendSMS(message: SMSMessage): Promise<NotificationResult> {
        if (!this.isConfigured()) {
            return {
                success: false,
                error: 'Twilio SMS provider not configured',
            };
        }

        try {
            const result = await this.client.messages.create({
                to: message.to,
                from: this.fromNumber,
                body: message.content,
            });

            this.logger.log(`SMS sent successfully to ${message.to}, sid: ${result.sid}`);

            return {
                success: true,
                messageId: result.sid,
                metadata: {
                    to: result.to,
                    status: result.status,
                    dateCreated: result.dateCreated,
                    dateSent: result.dateSent,
                },
            };
        } catch (error) {
            this.logger.error(`Failed to send SMS to ${message.to}:`, error);

            return {
                success: false,
                error: error.message,
                metadata: {
                    code: error.code,
                    moreInfo: error.moreInfo,
                },
            };
        }
    }

    async validateConfiguration(): Promise<boolean> {
        return this.isConfigured();
    }

    async send(message: NotificationMessage): Promise<NotificationResult> {
        const smsMessage: SMSMessage = {
            to: message.recipient,
            content: message.content,
        };

        return this.sendSMS(smsMessage);
    }

    async getStatus(): Promise<{ available: boolean; configured: boolean; error?: string }> {
        const configured = this.isConfigured();

        return {
            available: configured,
            configured,
            error: configured ? undefined : 'Twilio SMS provider not configured',
        };
    }
}
