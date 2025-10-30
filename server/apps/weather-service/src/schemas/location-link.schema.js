"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BulkLocationLinkSchema = exports.LocationQuerySchema = exports.UpdateLocationLinkSchema = exports.CreateLocationLinkSchema = exports.LocationLinkSchema = void 0;
const zod_1 = require("zod");
exports.LocationLinkSchema = zod_1.z.object({
    id: zod_1.z.string().optional(),
    fieldId: zod_1.z.string().min(1, 'Field ID is required'),
    fieldName: zod_1.z.string().min(1, 'Field name is required'),
    tenantId: zod_1.z.string().min(1, 'Tenant ID is required'),
    latitude: zod_1.z.number()
        .min(-90, 'Latitude must be between -90 and 90')
        .max(90, 'Latitude must be between -90 and 90'),
    longitude: zod_1.z.number()
        .min(-180, 'Longitude must be between -180 and 180')
        .max(180, 'Longitude must be between -180 and 180'),
    elevation: zod_1.z.number().optional(),
    timezone: zod_1.z.string().optional(),
    country: zod_1.z.string().optional(),
    region: zod_1.z.string().optional(),
    city: zod_1.z.string().optional(),
    metadata: zod_1.z.record(zod_1.z.string(), zod_1.z.any()).default({}),
    isActive: zod_1.z.boolean().default(true),
    lastWeatherUpdate: zod_1.z.date().optional(),
    createdAt: zod_1.z.date().optional(),
    updatedAt: zod_1.z.date().optional(),
});
exports.CreateLocationLinkSchema = exports.LocationLinkSchema.omit({
    id: true,
    lastWeatherUpdate: true,
    createdAt: true,
    updatedAt: true,
});
exports.UpdateLocationLinkSchema = exports.LocationLinkSchema.partial().omit({
    id: true,
    fieldId: true,
    tenantId: true,
    createdAt: true,
    updatedAt: true,
});
exports.LocationQuerySchema = zod_1.z.object({
    latitude: zod_1.z.number()
        .min(-90, 'Latitude must be between -90 and 90')
        .max(90, 'Latitude must be between -90 and 90'),
    longitude: zod_1.z.number()
        .min(-180, 'Longitude must be between -180 and 180')
        .max(180, 'Longitude must be between -180 and 180'),
    radius: zod_1.z.number().min(0).max(100).default(10), // km
});
exports.BulkLocationLinkSchema = zod_1.z.object({
    locations: zod_1.z.array(exports.CreateLocationLinkSchema).min(1).max(100),
});
//# sourceMappingURL=location-link.schema.js.map