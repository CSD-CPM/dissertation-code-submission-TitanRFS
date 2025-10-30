/**
 * Seed script for weather notification templates
 * 
 * This script creates the necessary templates for weather notifications
 * in the notification service database.
 */

import { connect, disconnect, model, models, Model } from 'mongoose';
import { Template, TemplateSchema } from '../src/entities/template.entity';

const TemplateModel: Model<Template> =
  (models.Template as Model<Template>) || model<Template>('Template', TemplateSchema);

// Weather notification templates
const weatherTemplates = [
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
    createdBy: 'system'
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
    createdBy: 'system'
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
    createdBy: 'system'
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
    createdBy: 'system'
  }
];

async function seedWeatherTemplates() {
  try {
    // Connect to MongoDB
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/notification_db';
    await connect(mongoUri);
    console.log('Connected to MongoDB');

    // Insert templates
    for (const templateData of weatherTemplates) {
      // Check if template already exists
      const existingTemplate = await TemplateModel.findOne({ 
        name: templateData.name,
        type: templateData.type
      });

      if (existingTemplate) {
        console.log(`Template "${templateData.name}" already exists, skipping...`);
        continue;
      }

      // Create new template
      const template = new TemplateModel(templateData);
      await template.save();
      console.log(`Created template: ${templateData.name}`);
    }

    console.log('Weather notification templates seeded successfully!');
  } catch (error) {
    console.error('Error seeding weather templates:', error);
  } finally {
    await disconnect();
    console.log('Disconnected from MongoDB');
  }
}

// Run the seed function
if (require.main === module) {
  seedWeatherTemplates();
}
