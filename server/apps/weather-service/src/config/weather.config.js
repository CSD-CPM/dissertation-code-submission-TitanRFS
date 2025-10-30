"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const config_1 = require("@nestjs/config");
exports.default = (0, config_1.registerAs)('weather', () => ({
    provider: process.env.WEATHER_PROVIDER || 'openweathermap',
    apiKey: process.env.WEATHER_API_KEY,
    baseUrl: process.env.WEATHER_BASE_URL || 'https://api.openweathermap.org/data/2.5',
    timeout: parseInt(process.env.WEATHER_API_TIMEOUT, 10) || 5000,
    retries: parseInt(process.env.WEATHER_API_RETRIES, 10) || 3,
    cache: {
        currentWeatherTtl: parseInt(process.env.CURRENT_WEATHER_CACHE_TTL, 10) || 600, // 10 minutes
        forecastTtl: parseInt(process.env.FORECAST_CACHE_TTL, 10) || 3600, // 1 hour
        alertsTtl: parseInt(process.env.ALERTS_CACHE_TTL, 10) || 300, // 5 minutes
    },
    units: process.env.WEATHER_UNITS || 'metric', // metric, imperial, standard
    language: process.env.WEATHER_LANGUAGE || 'en',
}));
//# sourceMappingURL=weather.config.js.map