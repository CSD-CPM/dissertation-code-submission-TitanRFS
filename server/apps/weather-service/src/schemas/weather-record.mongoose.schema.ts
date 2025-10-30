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
    main: string;

    @Prop({ required: true })
    description: string;

    @Prop()
    icon?: string;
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
    unit: string;
}

@Schema({ _id: false })
export class Wind {
    @Prop({ required: true })
    speed: number;

    @Prop()
    direction?: number;

    @Prop()
    gust?: number;

    @Prop()
    unit: string;
}

@Schema({ _id: false })
export class Precipitation {
    @Prop()
    rain1h?: number;

    @Prop()
    rain3h?: number;

    @Prop()
    snow1h?: number;

    @Prop()
    snow3h?: number;

    @Prop()
    probability?: number;
}

@Schema({ _id: false })
export class WeatherAlert {
    @Prop({ required: true })
    event: string;

    @Prop({ required: true })
    description: string;

    @Prop({ required: true })
    severity: string;

    @Prop({ required: true })
    start: Date;

    @Prop({ required: true })
    end: Date;

    @Prop()
    areas?: string[];

    @Prop()
    tags?: string[];
}

@Schema({ timestamps: true })
export class WeatherRecord extends Document {
    @Prop({ required: true, index: true })
    locationId: string;

    @Prop({ required: true })
    latitude: number;

    @Prop({ required: true })
    longitude: number;

    @Prop({ required: true, enum: WeatherDataType, index: true })
    dataType: WeatherDataType;

    @Prop({ required: true, enum: WeatherProvider })
    provider: WeatherProvider;

    @Prop({ required: true, index: true })
    timestamp: Date;

    @Prop({ required: true })
    fetchedAt: Date;

    @Prop({ type: Temperature })
    temperature?: Temperature;

    @Prop()
    humidity?: number;

    @Prop()
    pressure?: number;

    @Prop()
    visibility?: number;

    @Prop()
    uvIndex?: number;

    @Prop()
    cloudCover?: number;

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
    rawData: Record<string, any>;

    @Prop({ type: Object, default: {} })
    metadata: Record<string, any>;

    @Prop({ index: true })
    expiresAt: Date;

    @Prop()
    createdAt: Date;

    @Prop()
    updatedAt: Date;
}

export const WeatherRecordSchema = SchemaFactory.createForClass(WeatherRecord);

// Add indexes
WeatherRecordSchema.index({ locationId: 1, dataType: 1, timestamp: 1 });
WeatherRecordSchema.index({ latitude: 1, longitude: 1 });
WeatherRecordSchema.index({ dataType: 1, timestamp: 1 });
WeatherRecordSchema.index({ provider: 1, fetchedAt: 1 });
WeatherRecordSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });