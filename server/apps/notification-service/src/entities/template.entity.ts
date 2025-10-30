import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export enum TemplateType {
    EMAIL = 'email',
    SMS = 'sms',
    PUSH = 'push',
    IN_APP = 'in_app',
}

export enum TemplateCategory {
    SYSTEM = 'system',
    MARKETING = 'marketing',
    TRANSACTIONAL = 'transactional',
    ALERT = 'alert',
    REMINDER = 'reminder',
}

@Schema({ timestamps: true })
export class Template extends Document {
    @Prop({ required: true, maxlength: 200 })
    name: string;

    @Prop()
    description?: string;

    @Prop({ required: true, enum: TemplateType })
    type: TemplateType;

    @Prop({ required: true, enum: TemplateCategory })
    category: TemplateCategory;

    @Prop({ maxlength: 500 })
    subject?: string;

    @Prop({ required: true })
    content: string;

    @Prop({ type: [String], default: [] })
    variables: string[];

    @Prop({ default: true })
    isActive: boolean;

    @Prop({ default: 1 })
    version: number;

    @Prop({ type: [String], default: [] })
    tags: string[];

    @Prop({ type: Object, default: {} })
    metadata: Record<string, any>;

    @Prop({ required: true })
    createdBy: string;

    @Prop()
    createdAt: Date;

    @Prop()
    updatedAt: Date;

    // Virtual getters
    get isEmail(): boolean {
        return this.type === TemplateType.EMAIL;
    }

    get isSMS(): boolean {
        return this.type === TemplateType.SMS;
    }

    get isPush(): boolean {
        return this.type === TemplateType.PUSH;
    }

    get isInApp(): boolean {
        return this.type === TemplateType.IN_APP;
    }
}

export const TemplateSchema = SchemaFactory.createForClass(Template);

// Add indexes
TemplateSchema.index({ name: 1 });
TemplateSchema.index({ type: 1 });
TemplateSchema.index({ category: 1 });
TemplateSchema.index({ isActive: 1 });
TemplateSchema.index({ tags: 1 });
TemplateSchema.index({ createdBy: 1 });

// Add virtual getters
TemplateSchema.virtual('isEmail').get(function () {
    return this.type === TemplateType.EMAIL;
});

TemplateSchema.virtual('isSMS').get(function () {
    return this.type === TemplateType.SMS;
});

TemplateSchema.virtual('isPush').get(function () {
    return this.type === TemplateType.PUSH;
});

TemplateSchema.virtual('isInApp').get(function () {
    return this.type === TemplateType.IN_APP;
});