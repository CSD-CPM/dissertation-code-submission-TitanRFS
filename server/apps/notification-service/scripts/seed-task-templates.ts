/**
 * Seed script for task assignment notification templates
 * 
 * This script creates the necessary templates for task assignment notifications
 * in the notification service database.
 */

import { connect, disconnect, model, models, Model } from 'mongoose';
import { Template, TemplateSchema } from '../src/entities/template.entity';

const TemplateModel: Model<Template> =
  (models.Template as Model<Template>) || model<Template>('Template', TemplateSchema);

// Task assignment notification templates
const taskTemplates = [
  {
    name: 'Task Assignment Notification',
    description: 'Email notification sent when a task is assigned to a staff member',
    type: 'email',
    category: 'system',
    subject: 'New Task Assigned: {{taskTitle}}',
    content: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Task Assignment</title>
  <style>
    body { 
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
      line-height: 1.6; 
      color: #333; 
      background-color: #f5f5f5;
      margin: 0;
      padding: 0;
    }
    .container { 
      max-width: 600px; 
      margin: 20px auto; 
      background-color: white;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    .header { 
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white; 
      padding: 30px 20px; 
      text-align: center; 
    }
    .header h1 {
      margin: 0;
      font-size: 24px;
      font-weight: 600;
    }
    .content { 
      padding: 30px 20px; 
    }
    .greeting {
      font-size: 18px;
      margin-bottom: 20px;
      color: #2c3e50;
    }
    .task-card { 
      border: 1px solid #e0e0e0; 
      border-radius: 8px; 
      padding: 20px; 
      margin: 20px 0; 
      background-color: #f9f9f9;
    }
    .task-title { 
      font-size: 20px; 
      font-weight: bold; 
      color: #667eea; 
      margin-bottom: 15px;
    }
    .task-description {
      color: #555;
      margin-bottom: 15px;
      padding: 10px;
      background-color: white;
      border-left: 3px solid #667eea;
    }
    .task-details { 
      display: flex; 
      flex-wrap: wrap;
      gap: 15px;
      margin-top: 20px; 
    }
    .detail-item { 
      flex: 1 1 45%;
      min-width: 200px;
    }
    .detail-label {
      font-size: 12px;
      color: #888;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 5px;
    }
    .detail-value {
      font-size: 14px;
      color: #333;
      font-weight: 500;
    }
    .priority {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 12px;
      font-size: 12px;
      font-weight: bold;
      text-transform: uppercase;
    }
    .priority-urgent {
      background-color: #fee;
      color: #c33;
    }
    .priority-high {
      background-color: #ffeaa7;
      color: #d63031;
    }
    .priority-medium {
      background-color: #dfe6e9;
      color: #2d3436;
    }
    .priority-low {
      background-color: #e3f2fd;
      color: #1976d2;
    }
    .notes-section {
      margin: 20px 0;
      padding: 15px;
      background-color: #fff9e6;
      border-left: 4px solid #ffc107;
      border-radius: 4px;
    }
    .notes-section h3 {
      margin: 0 0 10px 0;
      font-size: 14px;
      color: #f57f17;
    }
    .action-button {
      display: inline-block;
      margin-top: 20px;
      padding: 12px 30px;
      background-color: #667eea;
      color: white;
      text-decoration: none;
      border-radius: 5px;
      font-weight: 500;
    }
    .footer { 
      background-color: #f8f9fa; 
      padding: 20px; 
      text-align: center; 
      font-size: 12px; 
      color: #6c757d;
      border-top: 1px solid #e9ecef;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>📋 New Task Assignment</h1>
    </div>
    <div class="content">
      <div class="greeting">Hello {{staffName}},</div>
      <p>You have been assigned a new task. Here are the details:</p>
      
      <div class="task-card">
        <div class="task-title">{{taskTitle}}</div>
        
        <div class="task-description">
          <strong>Description:</strong><br>
          {{taskDescription}}
        </div>
        
        <div class="task-details">
          <div class="detail-item">
            <div class="detail-label">Priority</div>
            <div class="detail-value">
              <span class="priority priority-{{taskPriority}}">{{taskPriority}}</span>
            </div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Status</div>
            <div class="detail-value">{{taskStatus}}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Due Date</div>
            <div class="detail-value">{{dueDate}}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Start Date</div>
            <div class="detail-value">{{startDate}}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Estimated Hours</div>
            <div class="detail-value">{{estimatedHours}}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Field Information</div>
            <div class="detail-value">{{fieldInfo}}</div>
          </div>
        </div>
      </div>
      
      <div class="notes-section">
        <h3>📝 Additional Notes</h3>
        <p style="margin: 0; color: #5d4037;">{{notes}}</p>
      </div>
      
      <p>This task was assigned to you by <strong>{{assignedBy}}</strong> on {{assignmentDate}}.</p>
      
      <p style="margin-top: 25px;">Please log in to the AgriManager platform to view more details and update the task status.</p>
      
      <p style="margin-top: 30px; color: #666;">Best regards,<br>The AgriManager Team</p>
    </div>
    <div class="footer">
      <p>You're receiving this email because a task was assigned to you in the AgriManager platform.</p>
      <p>Assignment Date: {{assignmentDate}}</p>
    </div>
  </div>
</body>
</html>
`,
    variables: [
      'staffName', 
      'taskTitle', 
      'taskDescription', 
      'taskPriority', 
      'taskStatus', 
      'dueDate', 
      'startDate', 
      'estimatedHours', 
      'fieldInfo', 
      'assignedBy', 
      'notes', 
      'assignmentDate'
    ],
    isActive: true,
    version: 1,
    tags: ['task', 'assignment', 'agriculture', 'staff'],
    metadata: { source: 'task-staff-service' },
    createdBy: 'system'
  },
  {
    name: 'Task Assignment Notification (SMS)',
    description: 'SMS notification sent when a task is assigned to a staff member',
    type: 'sms',
    category: 'system',
    content: 'New task assigned: "{{taskTitle}}". Priority: {{taskPriority}}. Due: {{dueDate}}. Check AgriManager for details.',
    variables: ['taskTitle', 'taskPriority', 'dueDate'],
    isActive: true,
    version: 1,
    tags: ['task', 'assignment', 'sms'],
    metadata: { source: 'task-staff-service', channel: 'sms' },
    createdBy: 'system'
  }
];

async function seedTaskTemplates() {
  try {
    // Connect to MongoDB
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/notification_db';
    await connect(mongoUri);
    console.log('Connected to MongoDB');

    // Insert templates
    for (const templateData of taskTemplates) {
      // Check if template already exists
      const existingTemplate = await TemplateModel.findOne({ 
        name: templateData.name,
        type: templateData.type
      });

      if (existingTemplate) {
        // Update existing template with new content
        await TemplateModel.updateOne(
          { _id: existingTemplate._id },
          { $set: templateData }
        );
        console.log(`Updated template "${templateData.name}" with ID: ${existingTemplate._id}`);
        console.log(`  Template ID for your service: '${existingTemplate._id}'`);
        continue;
      }

      // Create new template
      const template = new TemplateModel(templateData);
      const saved = await template.save();
      console.log(`Created template: ${templateData.name} with ID: ${saved._id}`);
      console.log(`  Template ID for your service: '${saved._id}'`);
    }

    console.log('\nTask assignment notification templates seeded successfully!');
    console.log('\nIMPORTANT: Copy the template ID above and update it in task-notification.service.ts');
  } catch (error) {
    console.error('Error seeding task templates:', error);
  } finally {
    await disconnect();
    console.log('Disconnected from MongoDB');
  }
}

// Run the seed function
if (require.main === module) {
  seedTaskTemplates();
}

export { seedTaskTemplates };

