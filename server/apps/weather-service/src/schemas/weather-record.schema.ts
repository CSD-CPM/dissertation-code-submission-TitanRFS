import { z } from 'zod';

export enum WeatherDataType {
    CURRENT = 'current',
    FORECAST = 'forecast',
    HISTORICAL = 'historical',
    ALERTS = 'alerts',
}

export enum WeatherProvider {
    OPENWEATHERMAP = 'openweathermap',
    WEATHERAPI = 'weatherapi',
    ACCUWEATHER = 'accuweather',
    MOCK = 'mock',
}

export const WeatherConditionSchema = z.object({
    main: z.string(),
    description: z.string(),
    icon: z.string().optional(),
});

export const TemperatureSchema = z.object({
    current: z.number(),
    feelsLike: z.number().optional(),
    min: z.number().optional(),
    max: z.number().optional(),
    unit: z.enum(['C', 'F', 'K']),
});

export const WindSchema = z.object({
    speed: z.number().min(0),
    direction: z.number().min(0).max(360).optional(),
    gust: z.number().min(0).optional(),
    unit: z.enum(['m/s', 'km/h', 'mph']),
});

export const PrecipitationSchema = z.object({
    rain1h: z.number().min(0).optional(),
    rain3h: z.number().min(0).optional(),
    snow1h: z.number().min(0).optional(),
    snow3h: z.number().min(0).optional(),
    probability: z.number().min(0).max(100).optional(),
});

export const WeatherAlertSchema = z.object({
    event: z.string(),
    description: z.string(),
    severity: z.enum(['Minor', 'Moderate', 'Severe', 'Extreme']),
    start: z.date(),
    end: z.date(),
    areas: z.array(z.string()).optional(),
    tags: z.array(z.string()).optional(),
});

export const WeatherRecordSchema = z.object({
    id: z.string().optional(),
    locationId: z.string(),
    latitude: z.number()
        .min(-90, 'Latitude must be between -90 and 90')
        .max(90, 'Latitude must be between -90 and 90'),
    longitude: z.number()
        .min(-180, 'Longitude must be between -180 and 180')
        .max(180, 'Longitude must be between -180 and 180'),
    dataType: z.nativeEnum(WeatherDataType),
    provider: z.nativeEnum(WeatherProvider),
    timestamp: z.date(),
    fetchedAt: z.date(),
    temperature: TemperatureSchema.optional(),
    humidity: z.number().min(0).max(100).optional(),
    pressure: z.number().min(0).optional(),
    visibility: z.number().min(0).optional(),
    uvIndex: z.number().min(0).optional(),
    cloudCover: z.number().min(0).max(100).optional(),
    condition: WeatherConditionSchema.optional(),
    wind: WindSchema.optional(),
    precipitation: PrecipitationSchema.optional(),
    alerts: z.array(WeatherAlertSchema).optional(),
    sunrise: z.date().optional(),
    sunset: z.date().optional(),
    moonPhase: z.string().optional(),
    rawData: z.record(z.string(), z.any()).default({}),
    metadata: z.record(z.string(), z.any()).default({}),
    expiresAt: z.date(),
    createdAt: z.date().optional(),
    updatedAt: z.date().optional(),
});

export const CreateWeatherRecordSchema = WeatherRecordSchema.omit({
    id: true,
    createdAt: true,
    updatedAt: true,
});

export const WeatherQuerySchema = z.object({
    latitude: z.number()
        .min(-90, 'Latitude must be between -90 and 90')
        .max(90, 'Latitude must be between -90 and 90'),
    longitude: z.number()
        .min(-180, 'Longitude must be between -180 and 180')
        .max(180, 'Longitude must be between -180 and 180'),
    dataType: z.nativeEnum(WeatherDataType).optional(),
    startDate: z.date().optional(),
    endDate: z.date().optional(),
    includeAlerts: z.boolean().default(false),
});

export const ForecastQuerySchema = z.object({
    latitude: z.number()
        .min(-90, 'Latitude must be between -90 and 90')
        .max(90, 'Latitude must be between -90 and 90'),
    longitude: z.number()
        .min(-180, 'Longitude must be between -180 and 180')
        .max(180, 'Longitude must be between -180 and 180'),
    days: z.number().min(1).max(16).default(5), // Most APIs support up to 16 days
    hourly: z.boolean().default(false),
});

export const HistoricalQuerySchema = z.object({
    latitude: z.number()
        .min(-90, 'Latitude must be between -90 and 90')
        .max(90, 'Latitude must be between -90 and 90'),
    longitude: z.number()
        .min(-180, 'Longitude must be between -180 and 180')
        .max(180, 'Longitude must be between -180 and 180'),
    startDate: z.date(),
    endDate: z.date(),
});

export type WeatherRecord = z.infer<typeof WeatherRecordSchema>;
export type CreateWeatherRecord = z.infer<typeof CreateWeatherRecordSchema>;
export type WeatherQuery = z.infer<typeof WeatherQuerySchema>;
export type ForecastQuery = z.infer<typeof ForecastQuerySchema>;
export type HistoricalQuery = z.infer<typeof HistoricalQuerySchema>;
export type WeatherCondition = z.infer<typeof WeatherConditionSchema>;
export type Temperature = z.infer<typeof TemperatureSchema>;
export type Wind = z.infer<typeof WindSchema>;
export type Precipitation = z.infer<typeof PrecipitationSchema>;
export type WeatherAlert = z.infer<typeof WeatherAlertSchema>;