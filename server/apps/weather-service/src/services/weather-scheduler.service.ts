import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import { WeatherDataService } from './weather-data.service';
import { LocationLinkService } from './location-link.service';
import { WeatherRecordService } from './weather-record.service';
import { FieldNotificationService } from './field-notification.service';

@Injectable()
export class WeatherSchedulerService {
    private readonly logger = new Logger(WeatherSchedulerService.name);
    private isSchedulerEnabled: boolean;

    constructor(
        private configService: ConfigService,
        private weatherDataService: WeatherDataService,
        private locationLinkService: LocationLinkService,
        private weatherRecordService: WeatherRecordService,
        private fieldNotificationService: FieldNotificationService,
    ) {
        this.isSchedulerEnabled = this.configService.get<boolean>('weather.scheduler.enabled', true);
    }

    /**
     * Update current weather data every 10 minutes
     */
    @Cron('*/10 * * * *', {
        name: 'update-current-weather',
        timeZone: 'UTC',
    })
    async updateCurrentWeatherData(): Promise<void> {
        if (!this.isSchedulerEnabled) {
            return;
        }

        this.logger.log('Starting scheduled current weather update');

        try {
            // Get all active location links
            const locationLinks = await this.locationLinkService.findAll('all', 1, 1000, true);
            const activeLinks = locationLinks.data;

            if (activeLinks.length === 0) {
                this.logger.log('No active location links found for weather update');
                return;
            }

            // Update weather data in batches
            const batchSize = 5;
            let updatedCount = 0;
            let errorCount = 0;

            for (let i = 0; i < activeLinks.length; i += batchSize) {
                const batch = activeLinks.slice(i, i + batchSize);

                const batchPromises = batch.map(async (link) => {
                    try {
                        await this.weatherDataService.getWeatherDataByField(
                            link.fieldId,
                            { forceRefresh: true },
                        );
                        updatedCount++;
                    } catch (error) {
                        this.logger.warn(`Failed to update weather for field ${link.fieldId}:`, error);
                        errorCount++;
                    }
                });

                await Promise.all(batchPromises);

                // Add delay between batches to respect API rate limits
                if (i + batchSize < activeLinks.length) {
                    await new Promise(resolve => setTimeout(resolve, 2000));
                }
            }

            this.logger.log(`Completed scheduled weather update: ${updatedCount} successful, ${errorCount} failed`);
        } catch (error) {
            this.logger.error('Failed to complete scheduled weather update:', error);
        }
    }

    /**
     * Update forecast data every hour
     */
    @Cron('0 * * * *', {
        name: 'update-forecast-data',
        timeZone: 'UTC',
    })
    async updateForecastData(): Promise<void> {
        if (!this.isSchedulerEnabled) {
            return;
        }

        this.logger.log('Starting scheduled forecast update');

        try {
            // Get all active location links
            const locationLinks = await this.locationLinkService.findAll('all', 1, 1000, true);
            const activeLinks = locationLinks.data;

            if (activeLinks.length === 0) {
                this.logger.log('No active location links found for forecast update');
                return;
            }

            // Update forecast data in smaller batches (forecasts are more expensive)
            const batchSize = 3;
            let updatedCount = 0;
            let errorCount = 0;

            for (let i = 0; i < activeLinks.length; i += batchSize) {
                const batch = activeLinks.slice(i, i + batchSize);

                const batchPromises = batch.map(async (link) => {
                    try {
                        await this.weatherDataService.getDailyForecast(
                            link.fieldId,
                            7, // 7 days
                            false, // don't include hourly
                            { forceRefresh: true },
                        );
                        updatedCount++;
                    } catch (error) {
                        this.logger.warn(`Failed to update forecast for field ${link.fieldId}:`, error);
                        errorCount++;
                    }
                });

                await Promise.all(batchPromises);

                // Add longer delay between batches for forecasts
                if (i + batchSize < activeLinks.length) {
                    await new Promise(resolve => setTimeout(resolve, 5000));
                }
            }

            this.logger.log(`Completed scheduled forecast update: ${updatedCount} successful, ${errorCount} failed`);
        } catch (error) {
            this.logger.error('Failed to complete scheduled forecast update:', error);
        }
    }

    /**
     * Check for weather alerts every 5 minutes
     */
    @Cron('*/5 * * * *', {
        name: 'check-weather-alerts',
        timeZone: 'UTC',
    })
    async checkWeatherAlerts(): Promise<void> {
        if (!this.isSchedulerEnabled) {
            return;
        }

        this.logger.log('Starting scheduled weather alerts check');

        try {
            // Get all active location links
            const locationLinks = await this.locationLinkService.findAll('all', 1, 1000, true);
            const activeLinks = locationLinks.data;

            if (activeLinks.length === 0) {
                this.logger.log('No active location links found for alerts check');
                return;
            }

            // Check alerts in batches
            const batchSize = 10; // Alerts are usually lightweight
            let checkedCount = 0;
            let alertsFound = 0;

            for (let i = 0; i < activeLinks.length; i += batchSize) {
                const batch = activeLinks.slice(i, i + batchSize);

                const batchPromises = batch.map(async (link) => {
                    try {
                        const alerts = await this.weatherDataService.getWeatherAlerts(
                            link.fieldId,
                            { forceRefresh: true },
                        );

                        if (alerts.length > 0) {
                            alertsFound += alerts.length;
                            this.logger.log(`Found ${alerts.length} alerts for field ${link.fieldId}`);
                        }

                        checkedCount++;
                    } catch (error) {
                        this.logger.warn(`Failed to check alerts for field ${link.fieldId}:`, error);
                    }
                });

                await Promise.all(batchPromises);

                // Add small delay between batches
                if (i + batchSize < activeLinks.length) {
                    await new Promise(resolve => setTimeout(resolve, 1000));
                }
            }

            this.logger.log(`Completed scheduled alerts check: ${checkedCount} fields checked, ${alertsFound} alerts found`);
        } catch (error) {
            this.logger.error('Failed to complete scheduled alerts check:', error);
        }
    }

    /**
     * Send daily weather notifications at 8:30 AM
     */
    @Cron('0 30 8 * * *', {
        name: 'send-daily-notifications',
        timeZone: 'UTC',
    })
    async sendDailyNotifications(): Promise<void> {
        if (!this.isSchedulerEnabled) {
            return;
        }

        this.logger.log('Starting scheduled daily weather notifications');

        try {
            await this.fieldNotificationService.sendDailyWeatherNotifications();
            this.logger.log('Completed scheduled daily weather notifications');
        } catch (error) {
            this.logger.error('Failed to send scheduled daily weather notifications:', error);
        }
    }

    /**
     * Clean up expired weather records daily at 2 AM
     */
    @Cron('0 2 * * *', {
        name: 'cleanup-expired-records',
        timeZone: 'UTC',
    })
    async cleanupExpiredRecords(): Promise<void> {
        if (!this.isSchedulerEnabled) {
            return;
        }

        this.logger.log('Starting scheduled cleanup of expired weather records');

        try {
            const result = await this.weatherRecordService.removeExpired();
            this.logger.log(`Cleaned up ${result.deletedCount} expired weather records`);
        } catch (error) {
            this.logger.error('Failed to cleanup expired weather records:', error);
        }
    }

    /**
     * Generate weather statistics weekly on Sunday at 3 AM
     */
    @Cron('0 3 * * 0', {
        name: 'generate-weather-stats',
        timeZone: 'UTC',
    })
    async generateWeatherStatistics(): Promise<void> {
        if (!this.isSchedulerEnabled) {
            return;
        }

        this.logger.log('Starting scheduled weather statistics generation');

        try {
            const stats = await this.weatherRecordService.getWeatherStats();
            this.logger.log('Weekly weather statistics:', stats);

            // Here you could store these stats in a separate collection
            // or send them to a monitoring system

        } catch (error) {
            this.logger.error('Failed to generate weather statistics:', error);
        }
    }

    /**
     * Manually trigger weather update for all fields
     */
    async triggerManualWeatherUpdate(tenantId?: string): Promise<{
        success: boolean;
        updatedCount: number;
        errorCount: number;
        duration: number;
    }> {
        const startTime = Date.now();
        this.logger.log(`Starting manual weather update${tenantId ? ` for tenant ${tenantId}` : ''}`);

        try {
            let locationLinks;

            if (tenantId) {
                locationLinks = await this.locationLinkService.findByTenantId(tenantId);
            } else {
                const result = await this.locationLinkService.findAll('all', 1, 10000, true);
                locationLinks = result.data;
            }

            if (locationLinks.length === 0) {
                return {
                    success: true,
                    updatedCount: 0,
                    errorCount: 0,
                    duration: Date.now() - startTime,
                };
            }

            // Update weather data for all fields
            const fieldIds = locationLinks.map(link => link.fieldId);
            const weatherData = await this.weatherDataService.getBulkWeatherData(
                fieldIds,
                { forceRefresh: true },
            );

            const updatedCount = Object.keys(weatherData).length;
            const errorCount = fieldIds.length - updatedCount;
            const duration = Date.now() - startTime;

            this.logger.log(`Manual weather update completed: ${updatedCount} successful, ${errorCount} failed in ${duration}ms`);

            return {
                success: true,
                updatedCount,
                errorCount,
                duration,
            };
        } catch (error) {
            this.logger.error('Failed to complete manual weather update:', error);
            throw error;
        }
    }

    /**
     * Enable or disable the scheduler
     */
    setSchedulerEnabled(enabled: boolean): void {
        this.isSchedulerEnabled = enabled;
        this.logger.log(`Weather scheduler ${enabled ? 'enabled' : 'disabled'}`);
    }

    /**
     * Get scheduler status
     */
    getSchedulerStatus(): {
        enabled: boolean;
        nextRuns: Record<string, Date>;
    } {
        // This would need to be implemented based on your scheduler implementation
        // For now, return basic status
        return {
            enabled: this.isSchedulerEnabled,
            nextRuns: {
                'update-current-weather': new Date(Date.now() + 10 * 60 * 1000), // Next 10 minutes
                'update-forecast-data': new Date(Date.now() + 60 * 60 * 1000), // Next hour
                'check-weather-alerts': new Date(Date.now() + 5 * 60 * 1000), // Next 5 minutes
                'cleanup-expired-records': new Date(Date.now() + 24 * 60 * 60 * 1000), // Next day
            },
        };
    }
}