import { Injectable, Logger } from '@nestjs/common';
import {
    IInAppProvider,
    InAppMessage,
    NotificationResult,
    NotificationProviderInterface,
    NotificationMessage
} from '../interfaces/notification-provider.interface';

@Injectable()
export class DatabaseInAppProvider implements IInAppProvider, NotificationProviderInterface {
    private readonly logger = new Logger(DatabaseInAppProvider.name);

    async sendInApp(message: InAppMessage): Promise<NotificationResult> {
        try {
            // For in-app notifications, we just log and return success
            // The actual notification is already stored in the database
            this.logger.log(`In-App Notification:
        User ID: ${message.userId}
        Title: ${message.title || 'No Title'}
        Content: ${message.content}
        Action URL: ${message.actionUrl || 'None'}
        Data: ${JSON.stringify(message.data || {})}
      `);

            // Simulate successful delivery
            const messageId = `inapp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

            return {
                success: true,
                messageId,
                metadata: {
                    provider: 'database',
                    timestamp: new Date().toISOString(),
                },
            };
        } catch (error) {
            this.logger.error(`Failed to send in-app notification to user ${message.userId}:`, error);

            return {
                success: false,
                error: error.message,
            };
        }
    }

    async validateConfiguration(): Promise<boolean> {
        // Database provider is always available
        return true;
    }

    async send(message: NotificationMessage): Promise<NotificationResult> {
        const inAppMessage: InAppMessage = {
            userId: message.recipient,
            title: message.subject,
            content: message.content,
            data: message.metadata,
        };

        return this.sendInApp(inAppMessage);
    }

    async getStatus(): Promise<{ available: boolean; configured: boolean; error?: string }> {
        return { available: true, configured: true };
    }
}