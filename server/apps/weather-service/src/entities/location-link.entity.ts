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
    elevation?: number; // meters above sea level

    @Prop()
    timezone?: string; // IANA timezone identifier

    @Prop()
    country?: string;

    @Prop()
    region?: string; // state/province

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

    // Helper methods
    get coordinates(): [number, number] {
        return [this.longitude, this.latitude];
    }

    get coordinatesString(): string {
        return `${this.latitude},${this.longitude}`;
    }

    distanceTo(otherLat: number, otherLon: number): number {
        const R = 6371; // Earth's radius in kilometers
        const dLat = this.toRadians(otherLat - this.latitude);
        const dLon = this.toRadians(otherLon - this.longitude);

        const a =
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(this.toRadians(this.latitude)) * Math.cos(this.toRadians(otherLat)) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);

        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }

    private toRadians(degrees: number): number {
        return degrees * (Math.PI / 180);
    }
}

export const LocationLinkSchema = SchemaFactory.createForClass(LocationLink);

// Add indexes
LocationLinkSchema.index({ fieldId: 1, tenantId: 1 }, { unique: true });
LocationLinkSchema.index({ latitude: 1, longitude: 1 });
LocationLinkSchema.index({ tenantId: 1, isActive: 1 });
LocationLinkSchema.index({ createdAt: 1 });

// Add geospatial index for location-based queries
LocationLinkSchema.index({
    location: '2dsphere'
});

// Virtual for GeoJSON point
LocationLinkSchema.virtual('location').get(function () {
    return {
        type: 'Point',
        coordinates: [this.longitude, this.latitude]
    };
});

// Add virtual getters
LocationLinkSchema.virtual('coordinates').get(function () {
    return [this.longitude, this.latitude];
});

LocationLinkSchema.virtual('coordinatesString').get(function () {
    return `${this.latitude},${this.longitude}`;
});
