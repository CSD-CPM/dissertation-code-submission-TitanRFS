import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { Task, TaskPriority } from '../entities/task.entity';
import { Staff } from '../entities/staff.entity';

interface TaskAssignmentNotificationData {
    task: Task;
    assignedStaff: Staff[];
    assignedBy: string;
    notes?: string;
    tenantId: string;
}

@Injectable()
export class TaskNotificationService {
    private readonly logger = new Logger(TaskNotificationService.name);
    private readonly notificationServiceUrl: string;
    private templateCache: Map<string, string> = new Map(); // Cache for template IDs

    constructor(
        private readonly configService: ConfigService,
        private readonly httpService: HttpService,
    ) {
        this.notificationServiceUrl = this.configService.get<string>('services.notificationService');
    }

    /**
     * Send task assignment notification emails to assigned staff members
     */
    async sendTaskAssignmentNotification(data: TaskAssignmentNotificationData): Promise<void> {
        const { task, assignedStaff, assignedBy, notes, tenantId } = data;

        this.logger.log(`Sending task assignment notifications for task "${task.title}" to ${assignedStaff.length} staff member(s)`);

        // Filter out staff without valid email addresses
        const validStaff = assignedStaff.filter(staff => {
            if (!staff.email) {
                this.logger.warn(`Staff member ${staff.id} has no email address, skipping notification`);
                return false;
            }

            // Skip test/demo emails
            const testDomains = ['example.com', 'test.com', 'demo.com'];
            const isTestEmail = testDomains.some(domain => staff.email.toLowerCase().includes(domain));
            
            if (isTestEmail) {
                this.logger.warn(`Skipping test/demo email: ${staff.email}`);
                return false;
            }

            return true;
        });

        if (validStaff.length === 0) {
            this.logger.warn('No valid staff members to send notifications to');
            return;
        }

        // Send notification to each assigned staff member
        for (const staff of validStaff) {
            try {
                await this.sendNotificationToStaff(staff, task, assignedBy, notes, tenantId);
                this.logger.log(`Task assignment notification sent to ${staff.fullName} (${staff.email})`);
            } catch (error) {
                this.logger.error(`Failed to send task assignment notification to ${staff.email}:`, error);
            }
        }
    }

    private async sendNotificationToStaff(
        staff: Staff,
        task: Task,
        assignedBy: string,
        notes: string | undefined,
        tenantId: string,
    ): Promise<void> {
        const variables = this.buildNotificationVariables(staff, task, assignedBy, notes);
        const priority = this.getNotificationPriority(task.priority);

        // Fetch template ID dynamically by name and type
        const templateId = await this.getTemplateId('Task Assignment Notification', 'email');

        const payload = {
            userId: staff.id,
            templateId: templateId,
            channels: ['email'],
            variables,
            priority,
            metadata: {
                taskId: task.id,
                taskTitle: task.title,
                staffId: staff.id,
                tenantId: tenantId,
                notificationType: 'task_assignment',
                email: staff.email,
                assignedBy,
            },
        };

        try {
            await firstValueFrom(
                this.httpService.post(`${this.notificationServiceUrl}/messaging/send`, payload, {
                    headers: {
                        'x-tenant-id': tenantId,
                        'x-user-id': staff.id,
                        'x-roles': 'system',
                        'x-scopes': 'task:assignment',
                    },
                }),
            );
        } catch (error) {
            this.logger.error(`HTTP request failed when sending notification to ${staff.email}:`, error.message);
            throw error;
        }
    }

    private buildNotificationVariables(
        staff: Staff,
        task: Task,
        assignedBy: string,
        notes?: string,
    ): Record<string, any> {
        return {
            staffName: staff.fullName,
            taskTitle: task.title,
            taskDescription: task.description || 'No description provided',
            taskPriority: this.formatPriority(task.priority),
            taskStatus: task.status,
            dueDate: task.dueDate ? this.formatDate(task.dueDate) : 'Not specified',
            startDate: task.startDate ? this.formatDate(task.startDate) : 'Not specified',
            estimatedHours: task.estimatedHours ? `${task.estimatedHours} hours` : 'Not specified',
            fieldInfo: task.fieldId ? `Field ID: ${task.fieldId}` : 'No field assigned',
            assignedBy: assignedBy,
            notes: notes || 'No additional notes',
            assignmentDate: this.formatDate(new Date()),
        };
    }

    private getNotificationPriority(taskPriority: TaskPriority): string {
        switch (taskPriority) {
            case TaskPriority.URGENT:
                return 'urgent';
            case TaskPriority.HIGH:
                return 'high';
            case TaskPriority.MEDIUM:
                return 'normal';
            case TaskPriority.LOW:
                return 'low';
            default:
                return 'normal';
        }
    }

    private formatPriority(priority: TaskPriority): string {
        switch (priority) {
            case TaskPriority.URGENT:
                return 'URGENT';
            case TaskPriority.HIGH:
                return 'HIGH';
            case TaskPriority.MEDIUM:
                return 'MEDIUM';
            case TaskPriority.LOW:
                return 'LOW';
            default:
                return priority;
        }
    }

    private formatDate(date: Date): string {
        return new Date(date).toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        });
    }

    /**
     * Fetch template ID by name and type from the notification service
     * Results are cached to avoid repeated API calls
     */
    private async getTemplateId(templateName: string, templateType: string): Promise<string> {
        const cacheKey = `${templateName}:${templateType}`;

        // Check cache first
        if (this.templateCache.has(cacheKey)) {
            return this.templateCache.get(cacheKey);
        }

        try {
            // Query notification service for template by name using the /name/:name endpoint
            const response = await firstValueFrom(
                this.httpService.get(`${this.notificationServiceUrl}/templates/name/${encodeURIComponent(templateName)}`),
            );

            const template = response.data;
            
            if (!template) {
                throw new Error(`Template not found: ${templateName}`);
            }
            
            // Verify the template type matches
            if (template.type !== templateType) {
                throw new Error(`Template type mismatch: expected ${templateType}, got ${template.type}`);
            }

            const templateId = template._id || template.id;
            
            // Cache the result
            this.templateCache.set(cacheKey, templateId);
            
            this.logger.log(`Fetched template ID for "${templateName}" (${templateType}): ${templateId}`);
            
            return templateId;
        } catch (error) {
            this.logger.error(`Failed to fetch template "${templateName}" (${templateType}):`, error.message);
            throw error;
        }
    }
}

