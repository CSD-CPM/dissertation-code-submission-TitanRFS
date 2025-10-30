"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HistoricalQuerySchema = exports.ForecastQuerySchema = exports.WeatherQuerySchema = exports.CreateWeatherRecordSchema = exports.WeatherRecordSchema = exports.WeatherAlertSchema = exports.PrecipitationSchema = exports.WindSchema = exports.TemperatureSchema = exports.WeatherConditionSchema = exports.WeatherProvider = exports.WeatherDataType = void 0;
const zod_1 = require("zod");
var WeatherDataType;
(function (WeatherDataType) {
    WeatherDataType["CURRENT"] = "current";
    WeatherDataType["FORECAST"] = "forecast";
    WeatherDataType["HISTORICAL"] = "historical";
    WeatherDataType["ALERTS"] = "alerts";
})(WeatherDataType || (exports.WeatherDataType = WeatherDataType = {}));
var WeatherProvider;
(function (WeatherProvider) {
    WeatherProvider["OPENWEATHERMAP"] = "openweathermap";
    WeatherProvider["WEATHERAPI"] = "weatherapi";
    WeatherProvider["ACCUWEATHER"] = "accuweather";
    WeatherProvider["MOCK"] = "mock";
})(WeatherProvider || (exports.WeatherProvider = WeatherProvider = {}));
exports.WeatherConditionSchema = zod_1.z.object({
    main: zod_1.z.string(),
    description: zod_1.z.string(),
    icon: zod_1.z.string().optional(),
});
exports.TemperatureSchema = zod_1.z.object({
    current: zod_1.z.number(),
    feelsLike: zod_1.z.number().optional(),
    min: zod_1.z.number().optional(),
    max: zod_1.z.number().optional(),
    unit: zod_1.z.enum(['C', 'F', 'K']),
});
exports.WindSchema = zod_1.z.object({
    speed: zod_1.z.number().min(0),
    direction: zod_1.z.number().min(0).max(360).optional(),
    gust: zod_1.z.number().min(0).optional(),
    unit: zod_1.z.enum(['m/s', 'km/h', 'mph']),
});
exports.PrecipitationSchema = zod_1.z.object({
    rain1h: zod_1.z.number().min(0).optional(),
    rain3h: zod_1.z.number().min(0).optional(),
    snow1h: zod_1.z.number().min(0).optional(),
    snow3h: zod_1.z.number().min(0).optional(),
    probability: zod_1.z.number().min(0).max(100).optional(),
});
exports.WeatherAlertSchema = zod_1.z.object({
    event: zod_1.z.string(),
    description: zod_1.z.string(),
    severity: zod_1.z.enum(['Minor', 'Moderate', 'Severe', 'Extreme']),
    start: zod_1.z.date(),
    end: zod_1.z.date(),
    areas: zod_1.z.array(zod_1.z.string()).optional(),
    tags: zod_1.z.array(zod_1.z.string()).optional(),
});
exports.WeatherRecordSchema = zod_1.z.object({
    id: zod_1.z.string().optional(),
    locationId: zod_1.z.string(),
    latitude: zod_1.z.number()
        .min(-90, 'Latitude must be between -90 and 90')
        .max(90, 'Latitude must be between -90 and 90'),
    longitude: zod_1.z.number()
        .min(-180, 'Longitude must be between -180 and 180')
        .max(180, 'Longitude must be between -180 and 180'),
    dataType: zod_1.z.nativeEnum(WeatherDataType),
    provider: zod_1.z.nativeEnum(WeatherProvider),
    timestamp: zod_1.z.date(),
    fetchedAt: zod_1.z.date(),
    temperature: exports.TemperatureSchema.optional(),
    humidity: zod_1.z.number().min(0).max(100).optional(),
    pressure: zod_1.z.number().min(0).optional(),
    visibility: zod_1.z.number().min(0).optional(),
    uvIndex: zod_1.z.number().min(0).optional(),
    cloudCover: zod_1.z.number().min(0).max(100).optional(),
    condition: exports.WeatherConditionSchema.optional(),
    wind: exports.WindSchema.optional(),
    precipitation: exports.PrecipitationSchema.optional(),
    alerts: zod_1.z.array(exports.WeatherAlertSchema).optional(),
    sunrise: zod_1.z.date().optional(),
    sunset: zod_1.z.date().optional(),
    moonPhase: zod_1.z.string().optional(),
    rawData: zod_1.z.record(zod_1.z.string(), zod_1.z.any()).default({}),
    metadata: zod_1.z.record(zod_1.z.string(), zod_1.z.any()).default({}),
    expiresAt: zod_1.z.date(),
    createdAt: zod_1.z.date().optional(),
    updatedAt: zod_1.z.date().optional(),
});
exports.CreateWeatherRecordSchema = exports.WeatherRecordSchema.omit({
    id: true,
    createdAt: true,
    updatedAt: true,
});
exports.WeatherQuerySchema = zod_1.z.object({
    latitude: zod_1.z.number()
        .min(-90, 'Latitude must be between -90 and 90')
        .max(90, 'Latitude must be between -90 and 90'),
    longitude: zod_1.z.number()
        .min(-180, 'Longitude must be between -180 and 180')
        .max(180, 'Longitude must be between -180 and 180'),
    dataType: zod_1.z.nativeEnum(WeatherDataType).optional(),
    startDate: zod_1.z.date().optional(),
    endDate: zod_1.z.date().optional(),
    includeAlerts: zod_1.z.boolean().default(false),
});
exports.ForecastQuerySchema = zod_1.z.object({
    latitude: zod_1.z.number()
        .min(-90, 'Latitude must be between -90 and 90')
        .max(90, 'Latitude must be between -90 and 90'),
    longitude: zod_1.z.number()
        .min(-180, 'Longitude must be between -180 and 180')
        .max(180, 'Longitude must be between -180 and 180'),
    days: zod_1.z.number().min(1).max(16).default(5), // Most APIs support up to 16 days
    hourly: zod_1.z.boolean().default(false),
});
exports.HistoricalQuerySchema = zod_1.z.object({
    latitude: zod_1.z.number()
        .min(-90, 'Latitude must be between -90 and 90')
        .max(90, 'Latitude must be between -90 and 90'),
    longitude: zod_1.z.number()
        .min(-180, 'Longitude must be between -180 and 180')
        .max(180, 'Longitude must be between -180 and 180'),
    startDate: zod_1.z.date(),
    endDate: zod_1.z.date(),
});
//# sourceMappingURL=weather-record.schema.js.map