import { Injectable, Logger } from '@nestjs/common';
import {
    ISMSProvider,
    SMSMessage,
    NotificationResult,
    NotificationProviderInterface,
    NotificationMessage
} from '../interfaces/notification-provider.interface';

@Injectable()
export class ConsoleSMSProvider implements ISMSProvider, NotificationProviderInterface {
    private readonly logger = new Logger(ConsoleSMSProvider.name);

    async sendSMS(message: SMSMessage): Promise<NotificationResult> {
        try {
            // Log SMS to console (for development/testing)
            this.logger.log(`SMS Message:
        To: ${message.to}
        From: ${message.from || 'System'}
        Content: ${message.content}
      `);

            // Simulate successful delivery
            const messageId = `sms_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

            return {
                success: true,
                messageId,
                metadata: {
                    provider: 'console',
                    timestamp: new Date().toISOString(),
                },
            };
        } catch (error) {
            this.logger.error(`Failed to send SMS to ${message.to}:`, error);

            return {
                success: false,
                error: error.message,
            };
        }
    }

    async validateConfiguration(): Promise<boolean> {
        // Console provider is always available
        return true;
    }

    async send(message: NotificationMessage): Promise<NotificationResult> {
        const smsMessage: SMSMessage = {
            to: message.recipient,
            content: message.content,
        };

        return this.sendSMS(smsMessage);
    }

    async getStatus(): Promise<{ available: boolean; configured: boolean; error?: string }> {
        return { available: true, configured: true };
    }
}