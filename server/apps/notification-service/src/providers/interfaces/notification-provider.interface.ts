export interface NotificationResult {
    success: boolean;
    messageId?: string;
    error?: string;
    metadata?: Record<string, any>;
}

export interface DeliveryResult {
    notificationId: string;
    success: boolean;
    messageId?: string;
    error?: string;
    channel: string;
    deliveredAt?: Date;
}

export interface NotificationMessage {
    recipient: string;
    subject?: string;
    content: string;
    metadata?: Record<string, any>;
}

export interface NotificationProviderInterface {
    send(message: NotificationMessage): Promise<NotificationResult>;
    getStatus?(): Promise<{ available: boolean; configured: boolean; error?: string }>;
    getDeliveryStatus?(messageId: string): Promise<{ status: string; deliveredAt?: Date; error?: string }>;
}

export interface EmailMessage {
    to: string;
    subject: string;
    content: string;
    from?: string;
    replyTo?: string;
    attachments?: Array<{
        filename: string;
        content: Buffer | string;
        contentType?: string;
    }>;
}

export interface SMSMessage {
    to: string;
    content: string;
    from?: string;
}

export interface PushMessage {
    token: string;
    title?: string;
    body: string;
    data?: Record<string, any>;
    badge?: number;
    sound?: string;
}

export interface InAppMessage {
    userId: string;
    title?: string;
    content: string;
    data?: Record<string, any>;
    actionUrl?: string;
}

export interface IEmailProvider {
    sendEmail(message: EmailMessage): Promise<NotificationResult>;
    validateConfiguration(): Promise<boolean>;
}

export interface ISMSProvider {
    sendSMS(message: SMSMessage): Promise<NotificationResult>;
    validateConfiguration(): Promise<boolean>;
}

export interface IPushProvider {
    sendPush(message: PushMessage): Promise<NotificationResult>;
    validateConfiguration(): Promise<boolean>;
}

export interface IInAppProvider {
    sendInApp(message: InAppMessage): Promise<NotificationResult>;
    validateConfiguration(): Promise<boolean>;
}