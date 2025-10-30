import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import {
    IEmailProvider,
    EmailMessage,
    NotificationResult,
    NotificationProviderInterface,
    NotificationMessage
} from '../interfaces/notification-provider.interface';

@Injectable()
export class SMTPEmailProvider implements IEmailProvider, NotificationProviderInterface {
    private readonly logger = new Logger(SMTPEmailProvider.name);
    private transporter: nodemailer.Transporter;

    constructor(private configService: ConfigService) {
        this.initializeTransporter();
    }

    private initializeTransporter(): void {
        const config = {
            host: this.configService.get<string>('SMTP_HOST'),
            port: this.configService.get<number>('SMTP_PORT', 587),
            secure: this.configService.get<number>('SMTP_PORT', 587) === 465,
            auth: {
                user: this.configService.get<string>('SMTP_USER'),
                pass: this.configService.get<string>('SMTP_PASS'),
            },
        };

        if (config.host && config.auth.user && config.auth.pass) {
            this.transporter = nodemailer.createTransport(config);
        } else {
            this.logger.warn('SMTP configuration incomplete, email provider disabled');
        }
    }

    async sendEmail(message: EmailMessage): Promise<NotificationResult> {
        if (!this.transporter) {
            return {
                success: false,
                error: 'SMTP provider not configured',
            };
        }

        try {
            const mailOptions: nodemailer.SendMailOptions = {
                from: message.from || this.configService.get<string>('SMTP_FROM'),
                to: message.to,
                subject: message.subject,
                html: message.content,
                replyTo: message.replyTo,
            };

            if (message.attachments) {
                mailOptions.attachments = message.attachments.map(attachment => ({
                    filename: attachment.filename,
                    content: attachment.content,
                    contentType: attachment.contentType,
                }));
            }

            const result = await this.transporter.sendMail(mailOptions);

            this.logger.log(`Email sent successfully to ${message.to}, messageId: ${result.messageId}`);

            return {
                success: true,
                messageId: result.messageId,
                metadata: {
                    accepted: result.accepted,
                    rejected: result.rejected,
                    response: result.response,
                },
            };
        } catch (error) {
            this.logger.error(`Failed to send email to ${message.to}:`, error);

            return {
                success: false,
                error: error.message,
                metadata: {
                    code: error.code,
                    command: error.command,
                },
            };
        }
    }

    async validateConfiguration(): Promise<boolean> {
        if (!this.transporter) {
            return false;
        }

        try {
            await this.transporter.verify();
            return true;
        } catch (error) {
            this.logger.error('SMTP configuration validation failed:', error);
            return false;
        }
    }

    async send(message: NotificationMessage): Promise<NotificationResult> {
        const emailMessage: EmailMessage = {
            to: message.recipient,
            subject: message.subject || 'Notification',
            content: message.content,
        };

        return this.sendEmail(emailMessage);
    }

    async getStatus(): Promise<{ available: boolean; configured: boolean; error?: string }> {
        const configured = !!this.transporter;
        let available = false;
        let error: string | undefined;

        if (configured) {
            try {
                await this.transporter.verify();
                available = true;
            } catch (err) {
                error = err.message;
            }
        } else {
            error = 'SMTP not configured';
        }

        return { available, configured, error };
    }
}