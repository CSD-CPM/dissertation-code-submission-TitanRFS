import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Template } from '../entities/template.entity';

@Injectable()
export class TemplateSeedService implements OnModuleInit {
    private readonly logger = new Logger(TemplateSeedService.name);

    constructor(
        @InjectModel(Template.name) private readonly templateModel: Model<Template>,
    ) {}

    async onModuleInit() {
        try {
            await this.seedTemplates();
        } catch (error) {
            this.logger.error('Failed to seed templates on startup', error);
            // Don't throw - allow service to start even if seeding fails
        }
    }

    async seedTemplates() {
        this.logger.log('🌱 Checking and seeding notification templates...');

        const weatherTemplates = this.getWeatherTemplates();
        const taskTemplates = this.getTaskTemplates();
        const allTemplates = [...weatherTemplates, ...taskTemplates];

        let createdCount = 0;
        let existingCount = 0;

        for (const templateData of allTemplates) {
            const exists = await this.templateModel.findOne({
                name: templateData.name,
                type: templateData.type,
            });

            if (exists) {
                existingCount++;
                continue;
            }

            await this.templateModel.create(templateData);
            createdCount++;
            this.logger.log(`✅ Created template: ${templateData.name} (${templateData.type})`);
        }

        this.logger.log(`📊 Template seeding complete: ${createdCount} created, ${existingCount} already existed`);
    }

    private getWeatherTemplates() {
        return [
            {
                name: 'Daily Weather Notification',
                description: 'Daily weather update for agricultural fields',
                type: 'email',
                category: 'system',
                subject: 'Daily Weather Update for {{fieldName}}',
                content: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Daily Weather Update</title>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #4CAF50; color: white; padding: 20px; text-align: center; }
    .content { padding: 20px; }
    .weather-card { border: 1px solid #ddd; border-radius: 8px; padding: 15px; margin: 15px 0; }
    .temperature { font-size: 24px; font-weight: bold; color: #2196F3; }
    .condition { font-size: 18px; margin: 10px 0; }
    .details { display: flex; justify-content: space-between; margin-top: 15px; }
    .detail { text-align: center; }
    .footer { background-color: #f1f1f1; padding: 15px; text-align: center; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>AgriManager Weather Update</h1>
    </div>
    <div class="content">
      <h2>Hello {{userName}},</h2>
      <p>Here's your daily weather update for <strong>{{fieldName}}</strong>:</p>
      
      <div class="weather-card">
        <div class="temperature">{{temperature}} {{temperatureUnit}}</div>
        <div class="condition">{{condition}}</div>
        
        <div class="details">
          <div class="detail">
            <div>HUMIDITY</div>
            <div>{{humidity}}%</div>
          </div>
          <div class="detail">
            <div>WIND</div>
            <div>{{windSpeed}} {{windUnit}}</div>
          </div>
        </div>
      </div>
      
      <p>This information can help you plan your agricultural activities for the day.</p>
      
      <p>Best regards,<br>The AgriManager Team</p>
    </div>
    <div class="footer">
      <p>You're receiving this email because you subscribed to daily weather updates for your fields.</p>
      <p>Date: {{date}}</p>
    </div>
  </div>
</body>
</html>
`,
                variables: ['userName', 'fieldName', 'temperature', 'temperatureUnit', 'condition', 'humidity', 'windSpeed', 'windUnit', 'date'],
                isActive: true,
                version: 1,
                tags: ['weather', 'daily', 'agriculture'],
                metadata: { source: 'weather-service' },
                createdBy: 'system',
            },
            {
                name: 'Weather Alert',
                description: 'Severe weather alert for agricultural fields',
                type: 'email',
                category: 'alert',
                subject: 'Weather Alert for {{fieldName}} - {{severity}}',
                content: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Weather Alert</title>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #f44336; color: white; padding: 20px; text-align: center; }
    .content { padding: 20px; }
    .alert-box { border-left: 5px solid #f44336; padding: 15px; background-color: #ffebee; margin: 15px 0; }
    .severity { font-weight: bold; color: #f44336; }
    .action { background-color: #fff3cd; border-left: 5px solid #ffc107; padding: 15px; margin: 15px 0; }
    .footer { background-color: #f1f1f1; padding: 15px; text-align: center; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Weather Alert</h1>
    </div>
    <div class="content">
      <h2>Hello {{userName}},</h2>
      
      <div class="alert-box">
        <p><span class="severity">SEVERE WEATHER ALERT</span></p>
        <p><strong>{{fieldName}}</strong> is experiencing <strong>{{alertDescription}}</strong>.</p>
      </div>
      
      <p><strong>Recommended Action:</strong> {{recommendedAction}}</p>
      
      <div class="action">
        <p>Please take immediate protective measures for your crops and farm infrastructure.</p>
      </div>
      
      <p>If you need assistance or advice, please contact your agricultural advisor.</p>
      
      <p>Stay safe,<br>The AgriManager Team</p>
    </div>
    <div class="footer">
      <p>You're receiving this alert because you subscribed to weather alerts for your fields.</p>
      <p>Date: {{date}}</p>
    </div>
  </div>
</body>
</html>
`,
                variables: ['userName', 'fieldName', 'alertDescription', 'severity', 'recommendedAction', 'date'],
                isActive: true,
                version: 1,
                tags: ['weather', 'alert', 'severe', 'agriculture'],
                metadata: { source: 'weather-service' },
                createdBy: 'system',
            },
            {
                name: 'Daily Weather Notification (SMS)',
                description: 'Concise SMS-friendly weather update for fields',
                type: 'sms',
                category: 'system',
                content: 'Weather update for {{fieldName}}: {{temperature}} {{temperatureUnit}}, {{condition}}. Humidity {{humidity}}%. Wind {{windSpeed}} {{windUnit}}.',
                variables: ['fieldName', 'temperature', 'temperatureUnit', 'condition', 'humidity', 'windSpeed', 'windUnit'],
                isActive: true,
                version: 1,
                tags: ['weather', 'daily', 'sms'],
                metadata: { source: 'weather-service', channel: 'sms' },
                createdBy: 'system',
            },
            {
                name: 'Weather Alert (SMS)',
                description: 'Severe weather alert delivered via SMS',
                type: 'sms',
                category: 'alert',
                content: 'Alert: {{alertDescription}} at {{fieldName}}. Severity {{severity}}. Action: {{recommendedAction}}.',
                variables: ['fieldName', 'alertDescription', 'severity', 'recommendedAction'],
                isActive: true,
                version: 1,
                tags: ['weather', 'alert', 'sms'],
                metadata: { source: 'weather-service', channel: 'sms' },
                createdBy: 'system',
            },
        ];
    }

    private getTaskTemplates() {
        return [
            {
                name: 'Task Assignment Notification',
                description: 'Email notification sent when a task is assigned to a staff member',
                type: 'email',
                category: 'system',
                subject: 'New Task Assignment: {{taskTitle}}',
                content: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Task Assignment</title>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #2196F3; color: white; padding: 20px; text-align: center; }
    .content { padding: 20px; }
    .task-card { border: 1px solid #ddd; border-radius: 8px; padding: 15px; margin: 15px 0; background-color: #f9f9f9; }
    .task-title { font-size: 20px; font-weight: bold; color: #2196F3; margin-bottom: 10px; }
    .priority { display: inline-block; padding: 5px 10px; border-radius: 4px; font-size: 12px; font-weight: bold; }
    .priority-high { background-color: #f44336; color: white; }
    .priority-medium { background-color: #ff9800; color: white; }
    .priority-low { background-color: #4CAF50; color: white; }
    .detail-row { margin: 10px 0; }
    .label { font-weight: bold; color: #555; }
    .footer { background-color: #f1f1f1; padding: 15px; text-align: center; font-size: 12px; }
    .button { display: inline-block; padding: 12px 24px; background-color: #2196F3; color: white; text-decoration: none; border-radius: 4px; margin-top: 15px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>New Task Assignment</h1>
    </div>
    <div class="content">
      <p>Hello {{staffName}},</p>
      <p>You have been assigned a new task:</p>
      
      <div class="task-card">
        <div class="task-title">{{taskTitle}}</div>
        <span class="priority priority-{{priorityClass}}">{{priority}} PRIORITY</span>
        
        <div class="detail-row">
          <span class="label">Due Date:</span> {{dueDate}}
        </div>
        
        <div class="detail-row">
          <span class="label">Location:</span> {{location}}
        </div>
        
        <div class="detail-row">
          <span class="label">Assigned By:</span> {{assignedBy}}
        </div>
        
        {{#if description}}
        <div class="detail-row">
          <span class="label">Description:</span><br>
          {{description}}
        </div>
        {{/if}}
        
        {{#if notes}}
        <div class="detail-row">
          <span class="label">Notes:</span><br>
          {{notes}}
        </div>
        {{/if}}
      </div>
      
      <p>Please review the task details and complete it by the due date.</p>
      
      <p>Best regards,<br>The AgriManager Team</p>
    </div>
    <div class="footer">
      <p>Task ID: {{taskId}}</p>
      <p>Date Assigned: {{dateAssigned}}</p>
    </div>
  </div>
</body>
</html>
`,
                variables: ['staffName', 'taskTitle', 'priority', 'priorityClass', 'dueDate', 'location', 'assignedBy', 'description', 'notes', 'taskId', 'dateAssigned'],
                isActive: true,
                version: 1,
                tags: ['task', 'assignment', 'staff'],
                metadata: { source: 'task-staff-service' },
                createdBy: 'system',
            },
            {
                name: 'Task Assignment Notification (SMS)',
                description: 'SMS notification for task assignment',
                type: 'sms',
                category: 'system',
                content: 'New task: {{taskTitle}}. Priority: {{priority}}. Due: {{dueDate}}. Location: {{location}}. Assigned by {{assignedBy}}.',
                variables: ['taskTitle', 'priority', 'dueDate', 'location', 'assignedBy'],
                isActive: true,
                version: 1,
                tags: ['task', 'assignment', 'sms'],
                metadata: { source: 'task-staff-service', channel: 'sms' },
                createdBy: 'system',
            },
        ];
    }
}


