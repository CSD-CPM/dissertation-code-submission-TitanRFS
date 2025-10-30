import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class LocationLink extends Document {
    @Prop({ required: true, index: true })
    fieldId: string;

    @Prop({ required: true })
    fieldName: string;

    @Prop({ required: true, index: true })
    tenantId: string;

    @Prop({ required: true })
    latitude: number;

    @Prop({ required: true })
    longitude: number;

    @Prop()
    elevation?: number;

    @Prop()
    timezone?: string;

    @Prop()
    country?: string;

    @Prop()
    region?: string;

    @Prop()
    city?: string;

    @Prop({ type: Object, default: {} })
    metadata: Record<string, any>;

    @Prop({ default: true })
    isActive: boolean;

    @Prop({ type: [String], default: ['email'] })
    notificationChannels: string[];

    @Prop()
    lastWeatherUpdate?: Date;

    @Prop()
    createdAt: Date;

    @Prop()
    updatedAt: Date;
}

export const LocationLinkSchema = SchemaFactory.createForClass(LocationLink);

// Add indexes
LocationLinkSchema.index({ fieldId: 1, tenantId: 1 }, { unique: true });
LocationLinkSchema.index({ latitude: 1, longitude: 1 });
LocationLinkSchema.index({ tenantId: 1, isActive: 1 });
LocationLinkSchema.index({ createdAt: 1 });
