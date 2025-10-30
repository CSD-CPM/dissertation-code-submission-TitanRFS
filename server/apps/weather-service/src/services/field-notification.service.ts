import { Injectable, Logger, Inject } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { firstValueFrom } from 'rxjs';
import { LocationLinkService } from './location-link.service';
import { WeatherProviderService } from './weather-provider.service';
import { LocationLink } from '../entities/location-link.entity';
import { CreateWeatherRecord } from '../schemas/weather-record.schema';

interface UserData {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
}

type NotificationChannel = 'email' | 'sms';

interface ChannelNotificationContent {
  subject?: string;
  content: string;
  variables?: Record<string, any>;
  tags?: string[];
  metadata?: Record<string, any>;
  priority?: string;
}

@Injectable()
export class FieldNotificationService {
  private readonly logger = new Logger(FieldNotificationService.name);
  private readonly fieldCropServiceUrl: string;
  private readonly authUserServiceUrl: string;
  private readonly notificationServiceUrl: string;
  private templateCache: Map<string, string> = new Map(); // Cache for template IDs

  constructor(
    private readonly configService: ConfigService,
    private readonly httpService: HttpService,
    private readonly locationLinkService: LocationLinkService,
    private readonly weatherProviderService: WeatherProviderService,
    @InjectModel(LocationLink.name) private locationLinkModel: Model<LocationLink>,
  ) {
    this.fieldCropServiceUrl = this.configService.get<string>('weather.serviceUrls.fieldCropService');
    this.authUserServiceUrl = this.configService.get<string>('weather.serviceUrls.authUserService');
    this.notificationServiceUrl = this.configService.get<string>('weather.serviceUrls.notificationService');
  }

  /**
   * Send daily weather notifications to users for their fields
   * @param specificUserId - If provided, only send to this user (for manual triggers)
   */
  @Cron('0 30 8 * * *') // Run every day at 8:30 AM
  async sendDailyWeatherNotifications(specificUserId?: string): Promise<void> {
    this.logger.log(specificUserId 
      ? `Starting weather notification process for user ${specificUserId}`
      : 'Starting daily weather notification process');

    try {
      // Get all active location links across all tenants
      const activeLinks = await this.locationLinkModel.find({ isActive: true }).exec();
      
      this.logger.log(`Processing ${activeLinks.length} active field locations`);

      for (const link of activeLinks) {
        try {
          // Get weather data for this field location
          const weatherData = await this.weatherProviderService.getCurrentWeather(
            link.id,
            link.latitude,
            link.longitude
          );

          if (!weatherData) {
            this.logger.warn(`No weather data available for field ${link.fieldName} (${link.fieldId})`);
            continue;
          }

          // Get users who should receive notifications
          let users: UserData[] = [];
          
          if (specificUserId) {
            // Manual trigger: only send to the specific user
            const allUsers = await this.getTenantUsers(link.tenantId);
            const specificUser = allUsers.find(u => u.id === specificUserId);
            if (specificUser && specificUser.email) {
              users = [specificUser];
              this.logger.log(`Sending notification for field ${link.fieldName} to current user: ${specificUser.email}`);
            } else {
              this.logger.warn(`Specific user ${specificUserId} not found or has no email`);
            }
          } else {
            // Automated daily run: send to all real users
            const allUsers = await this.getTenantUsers(link.tenantId);
            
            // Filter out demo/test users - only send to real email addresses
            users = allUsers.filter(user => {
              if (!user.email) return false;
              
              // Skip test/demo emails
              const testDomains = ['example.com', 'test.com', 'demo.com'];
              const isTestEmail = testDomains.some(domain => user.email.toLowerCase().includes(domain));
              
              return !isTestEmail;
            });
            
            this.logger.log(`Sending notifications for field ${link.fieldName} to ${users.length} real users (filtered from ${allUsers.length} total)`);
          }

          // Send notifications to each user
          for (const user of users) {
            await this.sendWeatherNotificationToUser(link, weatherData, user);
          }

          // Update last notification timestamp
          await this.locationLinkModel.findByIdAndUpdate(link.id, {
            lastWeatherUpdate: new Date(),
          });
        } catch (error) {
          this.logger.error(`Failed to process notifications for field ${link.fieldName}:`, error);
        }
      }

      this.logger.log('Daily weather notification process completed');
    } catch (error) {
      this.logger.error('Failed to send daily weather notifications:', error);
    }
  }

  /**
   * Get users for a tenant who want to receive weather notifications
   */
  private async getTenantUsers(tenantId: string): Promise<UserData[]> {
    try {
      // In a real implementation, you would filter users based on their notification preferences
      // For now, we'll get all users in the tenant
      const response = await firstValueFrom(
        this.httpService.get(`${this.authUserServiceUrl}/v1/users`, {
          headers: {
            'x-tenant-id': tenantId,
            'x-user-id': 'weather-service',
            'x-roles': 'system',
            'x-scopes': 'weather:read',
          },
        })
      );

      // Return only active users
      return response.data.data
        .filter((user: any) => user.status === 'ACTIVE')
        .map((user: any) => ({
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          phoneNumber: user.phoneNumber
            || user.profile?.phoneNumber
            || user.profile?.phone
            || user.contact?.phoneNumber
            || user.contact?.phone
            || undefined,
        }));
    } catch (error) {
      this.logger.error(`Failed to get users for tenant ${tenantId}:`, error);
      return [];
    }
  }

  /**
   * Send weather notification to a specific user
   */
  private async sendWeatherNotificationToUser(
    locationLink: LocationLink,
    weatherData: CreateWeatherRecord,
    user: UserData
  ): Promise<void> {
    const channels = this.getNotificationChannels(locationLink, 'daily');

    await this.dispatchNotificationAcrossChannels({
      type: 'daily',
      scope: 'weather:notify',
      locationLink,
      user,
      channels,
      buildContent: (channel) => this.buildDailyNotificationContent(channel, locationLink, weatherData, user),
    });
  }

  /**
   * Send immediate alert notification for severe weather conditions
   */
  async sendWeatherAlert(link: LocationLink, alertData: any): Promise<void> {
    try {
      // Get tenant users who should receive alerts
      const allUsers = await this.getTenantUsers(link.tenantId);
      
      // Filter out demo/test users - only send to real email addresses
      const users = allUsers.filter(user => {
        if (!user.email) return false;
        
        // Skip test/demo emails
        const testDomains = ['example.com', 'test.com', 'demo.com'];
        const isTestEmail = testDomains.some(domain => user.email.toLowerCase().includes(domain));
        
        return !isTestEmail;
      });

      for (const user of users) {
        const channels = this.getNotificationChannels(link, 'alert');

        await this.dispatchNotificationAcrossChannels({
          type: 'alert',
          scope: 'weather:alert',
          locationLink: link,
          user,
          channels,
          buildContent: (channel) => this.buildAlertNotificationContent(channel, link, alertData, user),
        });
      }

      this.logger.log(`Weather alert sent for field ${link.fieldName}`);
    } catch (error) {
      this.logger.error(`Failed to send weather alert for field ${link.fieldName}:`, error);
    }
  }

  private getNotificationChannels(
    locationLink: LocationLink,
    notificationType: 'daily' | 'alert',
  ): NotificationChannel[] {
    const allowedChannels: NotificationChannel[] = ['email', 'sms'];
    const metadataKey = notificationType === 'alert' ? 'alertChannels' : 'dailyChannels';

    const baseChannels =
      Array.isArray(locationLink.notificationChannels) && locationLink.notificationChannels.length > 0
        ? locationLink.notificationChannels
        : ['email'];

    const metadataChannels = Array.isArray(locationLink.metadata?.[metadataKey])
      ? locationLink.metadata[metadataKey]
      : baseChannels;

    const normalized = Array.from(
      new Set(
        metadataChannels
          .map((channel: any) =>
            typeof channel === 'string' ? channel.toLowerCase().replace('-', '_') : channel,
          )
          .filter((channel: any): channel is string => typeof channel === 'string'),
      ),
    )
      .map((channel) => (channel === 'text' ? 'sms' : channel) as string)
      .filter(
        (channel): channel is NotificationChannel =>
          allowedChannels.includes(channel as NotificationChannel),
      );

    if (!normalized.includes('email')) {
      normalized.unshift('email');
    }

    return normalized;
  }

  private async dispatchNotificationAcrossChannels(params: {
    type: 'daily' | 'alert';
    scope: string;
    locationLink: LocationLink;
    user: UserData;
    channels: NotificationChannel[];
    buildContent: (channel: NotificationChannel) => ChannelNotificationContent;
  }): Promise<void> {
    const { type, scope, locationLink, user, channels, buildContent } = params;

    if (!channels.length) {
      this.logger.warn(
        `No notification channels configured for field ${locationLink.fieldName}; skipping notifications`,
      );
      return;
    }

    for (const channel of channels) {
      const recipient = this.buildRecipient(channel, user);
      if (!recipient) {
        this.logger.warn(
          `Skipping ${channel} notification for user ${user.id} due to missing contact information`,
        );
        continue;
      }

      const message = buildContent(channel);
      if (!message?.content) {
        this.logger.warn(
          `Skipping ${channel} notification for user ${user.id}: no content generated`,
        );
        continue;
      }

      // Determine template name based on type and channel
      const templateName = type === 'daily' 
        ? (channel === 'email' ? 'Daily Weather Notification' : 'Daily Weather Notification (SMS)')
        : (channel === 'email' ? 'Weather Alert' : 'Weather Alert (SMS)');
      
      // Fetch template ID dynamically
      const templateId = await this.getTemplateId(templateName, channel);

      const payload = {
        userId: user.id,
        templateId: templateId,
        channels: [channel],
        variables: message.variables,
        priority: message.priority || (type === 'alert' ? 'urgent' : 'normal'),
        metadata: {
          ...message.metadata,
          fieldId: locationLink.fieldId,
          fieldName: locationLink.fieldName,
          tenantId: locationLink.tenantId,
          notificationType: type,
          channel,
          // Include recipient info as fallback for users without subscriptions
          email: user.email,
          phoneNumber: user.phoneNumber,
        },
      };

      try {
        await firstValueFrom(
          this.httpService.post(`${this.notificationServiceUrl}/messaging/send`, payload, {
            headers: {
              'x-tenant-id': locationLink.tenantId,
              'x-user-id': user.id,
              'x-roles': 'system',
              'x-scopes': scope,
            },
          }),
        );
        this.logger.log(
          `Weather ${type} notification via ${channel} sent to user ${this.formatUserName(
            user,
          )} for field ${locationLink.fieldName}`,
        );
      } catch (error) {
        this.logger.error(
          `Failed to send ${type} notification via ${channel} to user ${user.id}:`,
          error,
        );
      }
    }
  }

  private buildRecipient(
    channel: NotificationChannel,
    user: UserData,
  ): { userId: string; email?: string; phoneNumber?: string } | null {
    if (channel === 'email') {
      if (!user.email) {
        return null;
      }
      return { userId: user.id, email: user.email };
    }

    if (!user.phoneNumber) {
      return null;
    }

    return { userId: user.id, phoneNumber: user.phoneNumber };
  }

  private buildDailyNotificationContent(
    channel: NotificationChannel,
    locationLink: LocationLink,
    weatherData: CreateWeatherRecord,
    user: UserData,
  ): ChannelNotificationContent {
    const summary = this.summarizeWeather(weatherData);
    const variables = {
      userName: this.formatUserName(user),
      fieldName: locationLink.fieldName,
      temperature: summary.temperatureValue,
      temperatureUnit: summary.temperatureUnit,
      condition: summary.condition,
      humidity: summary.humidity,
      windSpeed: summary.windSpeed,
      windUnit: summary.windUnit,
      date: new Date().toLocaleDateString(),
    };

    const metadata = {
      temperature: summary.temperatureValue,
      humidity: summary.humidity,
      windSpeed: summary.windSpeed,
      condition: summary.condition,
    };

    if (channel === 'email') {
      const subject = `Daily Weather Update for ${locationLink.fieldName}`;
      const contentLines = [
        `Hello ${variables.userName},`,
        '',
        `Here's your daily weather update for ${locationLink.fieldName}:`,
        '',
        `• Temperature: ${summary.temperatureDisplay}`,
        `• Condition: ${summary.condition}`,
        `• Humidity: ${summary.humidityDisplay}`,
        `• Wind: ${summary.windDisplay}`,
        '',
        'Plan field activities accordingly and stay productive!',
        '',
        '– AgriManager Weather Service',
      ];

      return {
        subject,
        content: contentLines.join('\n'),
        variables,
        tags: ['weather', 'daily'],
        metadata,
        priority: 'normal',
      };
    }

    const smsContent = `Weather update for ${locationLink.fieldName}: ${summary.temperatureDisplay}, ${summary.condition}. Humidity ${summary.humidityDisplay}. Wind ${summary.windDisplay}.`;

    return {
      content: smsContent,
      variables,
      tags: ['weather', 'daily'],
      metadata,
      priority: 'normal',
    };
  }

  private buildAlertNotificationContent(
    channel: NotificationChannel,
    locationLink: LocationLink,
    alertData: any,
    user: UserData,
  ): ChannelNotificationContent {
    const severity = alertData?.severity || 'high';
    const description =
      alertData?.description || 'Severe weather conditions detected in your field.';
    const recommendedAction =
      alertData?.recommendedAction || 'Take immediate protective measures.';

    const variables = {
      userName: this.formatUserName(user),
      fieldName: locationLink.fieldName,
      alertDescription: description,
      severity,
      recommendedAction,
      date: new Date().toLocaleDateString(),
    };

    const metadata = {
      severity,
      alertDescription: description,
      recommendedAction,
    };

    if (channel === 'email') {
      const subject = `Weather Alert for ${locationLink.fieldName}`;
      const contentLines = [
        `Hello ${variables.userName},`,
        '',
        `Severe weather alert for ${locationLink.fieldName}!`,
        '',
        `• Condition: ${description}`,
        `• Severity: ${severity}`,
        recommendedAction ? `• Recommended action: ${recommendedAction}` : '',
        '',
        'Please take immediate action to protect your crops and equipment.',
        '',
        'Stay safe,',
        '– AgriManager Weather Service',
      ].filter((line): line is string => Boolean(line));

      return {
        subject,
        content: contentLines.join('\n'),
        variables,
        tags: ['weather', 'alert'],
        metadata,
        priority: 'urgent',
      };
    }

    const smsParts = [
      `Alert for ${locationLink.fieldName}: ${description}.`,
      `Severity: ${severity}.`,
      recommendedAction ? `Action: ${recommendedAction}.` : '',
    ].filter((part): part is string => Boolean(part));

    return {
      content: smsParts.join(' '),
      variables,
      tags: ['weather', 'alert'],
      metadata,
      priority: 'urgent',
    };
  }

  private summarizeWeather(weatherData: CreateWeatherRecord): {
    temperatureValue: number | null;
    temperatureUnit: string;
    temperatureDisplay: string;
    condition: string;
    humidity: number | null;
    humidityDisplay: string;
    windSpeed: number | null;
    windUnit: string;
    windDisplay: string;
  } {
    const temperatureValue =
      typeof weatherData?.temperature?.current === 'number'
        ? weatherData.temperature.current
        : null;
    const temperatureUnit = this.formatTemperatureUnit(weatherData?.temperature?.unit);
    const condition =
      weatherData?.condition?.description ||
      weatherData?.condition?.main ||
      'Clear skies';
    const humidity =
      typeof weatherData?.humidity === 'number' ? weatherData.humidity : null;
    const windSpeed =
      typeof weatherData?.wind?.speed === 'number' ? weatherData.wind.speed : null;
    const windUnit = this.normalizeWindUnit(weatherData?.wind?.unit);

    const temperatureDisplay =
      temperatureValue !== null ? `${temperatureValue} ${temperatureUnit}` : 'N/A';
    const humidityDisplay = humidity !== null ? `${humidity}%` : 'N/A';
    const windDisplay =
      windSpeed !== null ? `${windSpeed} ${windUnit}` : 'N/A';

    return {
      temperatureValue,
      temperatureUnit,
      temperatureDisplay,
      condition,
      humidity,
      humidityDisplay,
      windSpeed,
      windUnit,
      windDisplay,
    };
  }

  private formatTemperatureUnit(unit?: string): string {
    switch (unit) {
      case 'F':
        return '°F';
      case 'K':
        return 'K';
      case 'C':
      default:
        return '°C';
    }
  }

  private normalizeWindUnit(unit?: string): string {
    if (!unit) {
      return 'm/s';
    }

    const normalized = unit.toLowerCase();
    if (normalized === 'mps' || normalized === 'm/s') {
      return 'm/s';
    }
    if (normalized === 'kmh' || normalized === 'km/h') {
      return 'km/h';
    }
    if (normalized === 'mph') {
      return 'mph';
    }
    return unit;
  }

  private formatUserName(user: UserData): string {
    const parts = [user.firstName, user.lastName].filter(
      (value): value is string => Boolean(value),
    );
    if (parts.length === 0) {
      return user.email || user.id;
    }
    return parts.join(' ');
  }

  /**
   * Test notification functionality
   */
  async testNotification(tenantId: string, userId: string): Promise<void> {
    try {
      this.logger.log(`Testing weather notification for tenant ${tenantId}`);

      // Get a sample location link for testing
      const locationLinks = await this.locationLinkModel
        .find({ tenantId, isActive: true })
        .limit(1)
        .exec();

      if (locationLinks.length === 0) {
        this.logger.warn(`No active location links found for tenant ${tenantId}`);
        return;
      }

      const link = locationLinks[0];

      // Get weather data (mock data for testing)
      const mockWeatherData = {
        locationId: link.fieldId, // Use fieldId as locationId
        latitude: link.latitude,
        longitude: link.longitude,
        dataType: 'current' as any,
        provider: 'mock' as any,
        timestamp: new Date(),
        fetchedAt: new Date(),
        temperature: {
          current: 22,
          unit: 'C' as const
        },
        condition: {
          main: 'Clear',
          description: 'Clear skies'
        },
        humidity: 65,
        wind: {
          speed: 5,
          unit: 'km/h' as const
        },
        expiresAt: new Date(Date.now() + 3600000) // 1 hour from now
      };

      // Get user data for the test user
      const userData: UserData = {
        id: userId,
        email: 'test@example.com',
        firstName: 'Test',
        lastName: 'User'
      };

      // Send test notification
      await this.sendWeatherNotificationToUser(link, mockWeatherData, userData);

      this.logger.log(`Test notification sent successfully for tenant ${tenantId}`);
    } catch (error) {
      this.logger.error(`Failed to send test notification:`, error);
    }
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
