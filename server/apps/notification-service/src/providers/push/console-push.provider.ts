import { Injectable, Logger } from '@nestjs/common';
import {
    IPushProvider,
    PushMessage,
    NotificationResult,
    NotificationProviderInterface,
    NotificationMessage
} from '../interfaces/notification-provider.interface';

@Injectable()
export class ConsolePushProvider implements IPushProvider, NotificationProviderInterface {
    private readonly logger = new Logger(ConsolePushProvider.name);

    async sendPush(message: PushMessage): Promise<NotificationResult> {
        try {
            // Log push notification to console (for development/testing)
            this.logger.log(`Push Notification:
        Token: ${message.token}
        Title: ${message.title || 'No Title'}
        Body: ${message.body}
        Data: ${JSON.stringify(message.data || {})}
        Badge: ${message.badge || 0}
        Sound: ${message.sound || 'default'}
      `);

            // Simulate successful delivery
            const messageId = `push_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

            return {
                success: true,
                messageId,
                metadata: {
                    provider: 'console',
                    timestamp: new Date().toISOString(),
                },
            };
        } catch (error) {
            this.logger.error(`Failed to send push notification to ${message.token}:`, error);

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
        const pushMessage: PushMessage = {
            token: message.recipient,
            title: message.subject,
            body: message.content,
            data: message.metadata,
        };

        return this.sendPush(pushMessage);
    }

    async getStatus(): Promise<{ available: boolean; configured: boolean; error?: string }> {
        return { available: true, configured: true };
    }
}