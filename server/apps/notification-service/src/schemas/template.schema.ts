import { z } from 'zod';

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

export const TemplateSchema = z.object({
    id: z.string().optional(),
    name: z.string().min(1).max(200),
    description: z.string().optional(),
    type: z.nativeEnum(TemplateType),
    category: z.nativeEnum(TemplateCategory),
    subject: z.string().max(500).optional(), // For email templates
    content: z.string().min(1),
    variables: z.array(z.string()).default([]),
    isActive: z.boolean().default(true),
    version: z.number().int().positive().default(1),
    tags: z.array(z.string()).default([]),
    metadata: z.record(z.string(), z.any()).default({}),
    createdBy: z.string(),
    createdAt: z.date().optional(),
    updatedAt: z.date().optional(),
});

export const CreateTemplateSchema = TemplateSchema.omit({
    id: true,
    version: true,
    createdAt: true,
    updatedAt: true,
});

export const UpdateTemplateSchema = TemplateSchema.partial().omit({
    id: true,
    createdBy: true,
    createdAt: true,
    updatedAt: true,
});

export type Template = z.infer<typeof TemplateSchema>;
export type CreateTemplate = z.infer<typeof CreateTemplateSchema>;
export type UpdateTemplate = z.infer<typeof UpdateTemplateSchema>;