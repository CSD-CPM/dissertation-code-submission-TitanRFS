# Field Notification Service

## Overview

The Field Notification Service is responsible for sending weather notifications to users about their agricultural fields. It automatically sends daily weather updates and immediate alerts for severe weather conditions.

## Features

1. **Daily Weather Notifications**: Sends daily weather updates to users at 8:30 AM UTC
2. **Weather Alerts**: Sends immediate notifications for severe weather conditions
3. **Multi-channel Support**: Supports email and SMS notifications with per-field channel preferences
4. **Tenant Isolation**: Respects tenant boundaries for data privacy
5. **Configurable Templates**: Uses customizable notification templates

## Architecture

The service integrates with multiple other services:
- **Auth User Service**: Gets user information and notification preferences
- **Field Crop Service**: Gets field information and GPS coordinates
- **Notification Service**: Sends notifications using predefined templates
- **Weather Service**: Provides weather data for notifications

## Implementation Details

### Cron Jobs

1. **Daily Notifications** (`0 30 8 * * *`)
   - Runs every day at 8:30 AM UTC
   - Fetches weather data for all active fields
   - Sends notifications to all users in the tenant

2. **Weather Alerts** (Triggered by external events)
   - Sends immediate alerts when severe weather is detected
   - Notifies all users associated with affected fields

### Notification Templates

Four templates are provided (email + SMS variants):
1. **Daily Weather Notification**: HTML email with full weather summary
2. **Daily Weather Notification (SMS)**: Concise SMS-friendly weather snapshot
3. **Weather Alert**: HTML email containing alert details and recommended actions
4. **Weather Alert (SMS)**: High-priority SMS alert with actionable guidance

### Notification Channel Preferences

- Each `LocationLink` document now stores a `notificationChannels` array (default `['email']`).
- Set this field to include `'sms'` (e.g. `['email', 'sms']`) to opt the field into SMS updates.
- Optional metadata overrides:
  - `metadata.dailyChannels` controls channels used for routine updates.
  - `metadata.alertChannels` controls channels used for severe weather alerts.
- The system always falls back to email if no valid channels are configured or contact info is missing.

## API Endpoints

### Send Daily Notifications
```
POST /field-notifications/send-daily
```
Manually triggers the daily notification process (admin only)

### Send Test Notification
```
POST /field-notifications/test
```
Sends a test notification to verify the system is working

### Get Notification Status
```
GET /field-notifications/status
```
Returns the current status of the notification system

## Configuration

The service requires the following environment variables:

```env
# Service URLs
FIELD_CROP_SERVICE_URL=http://field-crop-service:3002
AUTH_USER_SERVICE_URL=http://auth-user-service:3001
NOTIFICATION_SERVICE_URL=http://notification-service:3006

# Weather Service Configuration
WEATHER_PROVIDER=openweathermap
WEATHER_API_KEY=your_api_key_here
WEATHER_BASE_URL=https://api.openweathermap.org/data/2.5
```

> **SMS delivery**: Configure the Notification Service with Twilio credentials to enable real text messages.
> ```
> TWILIO_ACCOUNT_SID=your_twilio_account_sid
> TWILIO_AUTH_TOKEN=your_twilio_auth_token
> TWILIO_SMS_FROM=+15551234567
> ```
> If these are not set, SMS deliveries are logged to the console for development.

## Setup Instructions

1. **Seed Notification Templates**:
   ```bash
   cd server/apps/notification-service
   npm run seed:weather
   ```

2. **Configure Environment Variables**:
   Update the environment variables in your `.env` files

3. **Start the Service**:
   ```bash
   npm run start:dev
   ```

## Testing

To test the notification functionality:

1. **Send Test Notification**:
   ```bash
   curl -X POST http://localhost:3007/v1/field-notifications/test \
     -H "x-tenant-id: your-tenant-id" \
     -H "x-user-id: your-user-id" \
     -H "x-roles: admin" \
     -H "Authorization: Bearer your-jwt-token"
   ```

2. **Manual Trigger**:
   ```bash
   curl -X POST http://localhost:3007/v1/field-notifications/send-daily \
     -H "x-tenant-id: your-tenant-id" \
     -H "x-user-id: your-user-id" \
     -H "x-roles: admin" \
     -H "Authorization: Bearer your-jwt-token"
   ```

## Extending the Service

### Adding New Notification Channels

To extend beyond the bundled email/SMS channels:

1. Register a provider in the Notification Service (e.g. push, in-app) and expose it via the `SMS_PROVIDER`-style token pattern.
2. Seed channel-specific templates (if the channel requires templating).
3. Update `FieldNotificationService` to map `notificationChannels` to the new channel name and supply the correct payload/recipient data.
4. (Optional) expose additional metadata overrides (`metadata.pushChannels`, etc.) to control per-field delivery.

### Adding New Weather Data

To include additional weather data in notifications:

1. Update the weather data retrieval in `weather-provider.service.ts`
2. Modify the notification template variables
3. Update the template content to display new data

## Troubleshooting

### Common Issues

1. **Notifications Not Sending**:
   - Check that all service URLs are correctly configured
   - Verify that the notification templates exist in the database
   - Ensure users have active status and valid email addresses

2. **Weather Data Missing**:
   - Confirm that fields have valid GPS coordinates
   - Check that the weather provider API key is valid
   - Verify network connectivity to the weather API

3. **Authentication Errors**:
   - Ensure JWT tokens are properly configured
   - Verify that service-to-service authentication headers are correct
   - Check that user roles and scopes are properly set

### Logs

Check the service logs for detailed error information:
```bash
docker logs agri-weather-service
```

## Future Improvements

1. **Personalized Notifications**: Allow users to customize notification frequency and content
2. **Localized Content**: Support multiple languages for notifications
3. **Advanced Weather Insights**: Include crop-specific recommendations based on weather data
4. **Integration with Mobile App**: Send push notifications to the mobile application
5. **Analytics Dashboard**: Track notification engagement and effectiveness
