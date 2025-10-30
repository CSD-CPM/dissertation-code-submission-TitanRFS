import { registerAs } from '@nestjs/config';

export default registerAs('weather', () => ({
    provider: process.env.WEATHER_PROVIDER || 'openweathermap',
    apiKey: process.env.WEATHER_API_KEY,
    baseUrl: process.env.WEATHER_BASE_URL || 'https://api.openweathermap.org/data/2.5',
    timeout: parseInt(process.env.WEATHER_API_TIMEOUT || '5000', 10),
    retries: parseInt(process.env.WEATHER_API_RETRIES || '3', 10),
    cache: {
        currentWeatherTtl: parseInt(process.env.CURRENT_WEATHER_CACHE_TTL || '600', 10), // 10 minutes
        forecastTtl: parseInt(process.env.FORECAST_CACHE_TTL || '3600', 10), // 1 hour
        alertsTtl: parseInt(process.env.ALERTS_CACHE_TTL || '300', 10), // 5 minutes
    },
    units: process.env.WEATHER_UNITS || 'metric', // metric, imperial, standard
    language: process.env.WEATHER_LANGUAGE || 'en',
    serviceUrls: {
        fieldCropService: process.env.FIELD_CROP_SERVICE_URL || 'http://field-crop-service:3002',
        authUserService: process.env.AUTH_USER_SERVICE_URL || 'http://auth-user-service:3001',
        notificationService: process.env.NOTIFICATION_SERVICE_URL || 'http://notification-service:3006',
    },
}));