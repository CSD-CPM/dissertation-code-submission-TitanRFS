import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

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

@Schema({ _id: false })
export class WeatherCondition {
    @Prop({ required: true })
    main: string; // e.g., "Rain", "Snow", "Clear"

    @Prop({ required: true })
    description: string; // e.g., "light rain", "clear sky"

    @Prop()
    icon?: string; // weather icon code
}

@Schema({ _id: false })
export class Temperature {
    @Prop({ required: true })
    current: number;

    @Prop()
    feelsLike?: number;

    @Prop()
    min?: number;

    @Prop()
    max?: number;

    @Prop()
    unit: string; // 'C', 'F', 'K'
}

@Schema({ _id: false })
export class Wind {
    @Prop({ required: true })
    speed: number;

    @Prop()
    direction?: number; // degrees

    @Prop()
    gust?: number;

    @Prop()
    unit: string; // 'm/s', 'km/h', 'mph'
}

@Schema({ _id: false })
export class Precipitation {
    @Prop()
    rain1h?: number; // mm in last 1 hour

    @Prop()
    rain3h?: number; // mm in last 3 hours

    @Prop()
    snow1h?: number; // mm in last 1 hour

    @Prop()
    snow3h?: number; // mm in last 3 hours

    @Prop()
    probability?: number; // percentage (0-100)
}

@Schema({ _id: false })
export class WeatherAlert {
    @Prop({ required: true })
    event: string; // e.g., "Thunderstorm Warning"

    @Prop({ required: true })
    description: string;

    @Prop({ required: true })
    severity: string; // e.g., "Minor", "Moderate", "Severe", "Extreme"

    @Prop({ required: true })
    start: Date;

    @Prop({ required: true })
    end: Date;

    @Prop()
    areas?: string[]; // affected areas

    @Prop()
    tags?: string[]; // alert tags
}

@Schema({ timestamps: true })
export class WeatherRecord extends Document {
    @Prop({ required: true, index: true })
    locationId: string; // Reference to LocationLink

    @Prop({ required: true })
    latitude: number;

    @Prop({ required: true })
    longitude: number;

    @Prop({ required: true, enum: WeatherDataType, index: true })
    dataType: WeatherDataType;

    @Prop({ required: true, enum: WeatherProvider })
    provider: WeatherProvider;

    @Prop({ required: true, index: true })
    timestamp: Date; // When the weather data is for

    @Prop({ required: true })
    fetchedAt: Date; // When the data was fetched

    @Prop({ type: Temperature })
    temperature?: Temperature;

    @Prop()
    humidity?: number; // percentage (0-100)

    @Prop()
    pressure?: number; // hPa

    @Prop()
    visibility?: number; // meters

    @Prop()
    uvIndex?: number;

    @Prop()
    cloudCover?: number; // percentage (0-100)

    @Prop({ type: WeatherCondition })
    condition?: WeatherCondition;

    @Prop({ type: Wind })
    wind?: Wind;

    @Prop({ type: Precipitation })
    precipitation?: Precipitation;

    @Prop({ type: [WeatherAlert] })
    alerts?: WeatherAlert[];

    @Prop()
    sunrise?: Date;

    @Prop()
    sunset?: Date;

    @Prop()
    moonPhase?: string;

    @Prop({ type: Object, default: {} })
    rawData: Record<string, any>; // Original API response

    @Prop({ type: Object, default: {} })
    metadata: Record<string, any>;

    @Prop({ index: true })
    expiresAt: Date; // TTL for automatic cleanup

    @Prop()
    createdAt: Date;

    @Prop()
    updatedAt: Date;

    // Helper methods
    get isExpired(): boolean {
        return this.expiresAt ? new Date() > this.expiresAt : false;
    }

    get isCurrent(): boolean {
        return this.dataType === WeatherDataType.CURRENT;
    }

    get isForecast(): boolean {
        return this.dataType === WeatherDataType.FORECAST;
    }

    get hasAlerts(): boolean {
        return this.alerts && this.alerts.length > 0;
    }

    get activeAlerts(): WeatherAlert[] {
        if (!this.alerts) return [];
        const now = new Date();
        return this.alerts.filter(alert => alert.start <= now && alert.end >= now);
    }

    get temperatureInCelsius(): number | undefined {
        if (!this.temperature) return undefined;

        switch (this.temperature.unit) {
            case 'F':
                return (this.temperature.current - 32) * 5 / 9;
            case 'K':
                return this.temperature.current - 273.15;
            case 'C':
            default:
                return this.temperature.current;
        }
    }

    get windSpeedInMps(): number | undefined {
        if (!this.wind) return undefined;

        switch (this.wind.unit) {
            case 'km/h':
                return this.wind.speed / 3.6;
            case 'mph':
                return this.wind.speed * 0.44704;
            case 'm/s':
            default:
                return this.wind.speed;
        }
    }
}

export const WeatherRecordSchema = SchemaFactory.createForClass(WeatherRecord);

// Add indexes
WeatherRecordSchema.index({ locationId: 1, dataType: 1, timestamp: 1 });
WeatherRecordSchema.index({ latitude: 1, longitude: 1 });
WeatherRecordSchema.index({ dataType: 1, timestamp: 1 });
WeatherRecordSchema.index({ provider: 1, fetchedAt: 1 });
WeatherRecordSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // TTL index

// Add geospatial index
WeatherRecordSchema.index({
    location: '2dsphere'
});

// Virtual for GeoJSON point
WeatherRecordSchema.virtual('location').get(function () {
    return {
        type: 'Point',
        coordinates: [this.longitude, this.latitude]
    };
});

// Add virtual getters
WeatherRecordSchema.virtual('isExpired').get(function () {
    return this.expiresAt ? new Date() > this.expiresAt : false;
});

WeatherRecordSchema.virtual('isCurrent').get(function () {
    return this.dataType === WeatherDataType.CURRENT;
});

WeatherRecordSchema.virtual('isForecast').get(function () {
    return this.dataType === WeatherDataType.FORECAST;
});

WeatherRecordSchema.virtual('hasAlerts').get(function () {
    return this.alerts && this.alerts.length > 0;
});

WeatherRecordSchema.virtual('activeAlerts').get(function () {
    if (!this.alerts) return [];
    const now = new Date();
    return this.alerts.filter(alert => alert.start <= now && alert.end >= now);
});