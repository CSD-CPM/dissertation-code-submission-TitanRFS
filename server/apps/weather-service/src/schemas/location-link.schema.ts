import { z } from 'zod';

export const LocationLinkSchema = z.object({
    id: z.string().optional(),
    fieldId: z.string().min(1, 'Field ID is required'),
    fieldName: z.string().min(1, 'Field name is required'),
    tenantId: z.string().min(1, 'Tenant ID is required'),
    latitude: z.number()
        .min(-90, 'Latitude must be between -90 and 90')
        .max(90, 'Latitude must be between -90 and 90'),
    longitude: z.number()
        .min(-180, 'Longitude must be between -180 and 180')
        .max(180, 'Longitude must be between -180 and 180'),
    elevation: z.number().optional(),
    timezone: z.string().optional(),
    country: z.string().optional(),
    region: z.string().optional(),
    city: z.string().optional(),
    metadata: z.record(z.string(), z.any()).default({}),
    notificationChannels: z.array(
        z.enum(['email', 'sms', 'push', 'in_app'], {
            errorMap: () => ({ message: 'Unsupported notification channel' }),
        })
    ).default(['email']),
    isActive: z.boolean().default(true),
    lastWeatherUpdate: z.date().optional(),
    createdAt: z.date().optional(),
    updatedAt: z.date().optional(),
});

export const CreateLocationLinkSchema = LocationLinkSchema.omit({
    id: true,
    lastWeatherUpdate: true,
    createdAt: true,
    updatedAt: true,
});

export const UpdateLocationLinkSchema = LocationLinkSchema.partial().omit({
    id: true,
    fieldId: true,
    tenantId: true,
    createdAt: true,
    updatedAt: true,
});

export const LocationQuerySchema = z.object({
    latitude: z.number()
        .min(-90, 'Latitude must be between -90 and 90')
        .max(90, 'Latitude must be between -90 and 90'),
    longitude: z.number()
        .min(-180, 'Longitude must be between -180 and 180')
        .max(180, 'Longitude must be between -180 and 180'),
    radius: z.number().min(0).max(100).default(10), // km
});

export const BulkLocationLinkSchema = z.object({
    locations: z.array(CreateLocationLinkSchema).min(1).max(100),
});

export type LocationLink = z.infer<typeof LocationLinkSchema>;
export type CreateLocationLink = z.infer<typeof CreateLocationLinkSchema>;
export type UpdateLocationLink = z.infer<typeof UpdateLocationLinkSchema>;
export type LocationQuery = z.infer<typeof LocationQuerySchema>;
export type BulkLocationLink = z.infer<typeof BulkLocationLinkSchema>;
