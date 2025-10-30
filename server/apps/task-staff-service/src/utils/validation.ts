import { PipeTransform, Injectable, ArgumentMetadata, BadRequestException } from '@nestjs/common';
import { z } from 'zod';

export interface ValidationError {
    field: string;
    message: string;
    code: string;
}

@Injectable()
export class ZodValidationPipe implements PipeTransform {
    constructor(private schema: z.ZodSchema) { }

    transform(value: any, metadata: ArgumentMetadata) {
        try {
            return this.schema.parse(value);
        } catch (error) {
            if (error instanceof z.ZodError) {
                const validationErrors = ValidationHelper.formatZodError(error);
                const errorResponse = ValidationHelper.createValidationError(validationErrors);
                throw new BadRequestException(errorResponse);
            }
            throw error;
        }
    }
}

export class ValidationHelper {
    static formatZodError(error: z.ZodError): ValidationError[] {
        return error.errors.map((err) => ({
            field: err.path.join('.'),
            message: err.message,
            code: err.code,
        }));
    }

    static createValidationError(errors: ValidationError[]) {
        return {
            code: 'VALIDATION_ERROR',
            message: 'Validation failed',
            details: { errors },
        };
    }

    static validateAndTransform<T>(schema: z.ZodSchema<T>, data: unknown): T {
        try {
            return schema.parse(data);
        } catch (error) {
            if (error instanceof z.ZodError) {
                const validationErrors = this.formatZodError(error);
                const errorResponse = this.createValidationError(validationErrors);
                throw new BadRequestException(errorResponse);
            }
            throw error;
        }
    }

    static validateQuery<T>(schema: z.ZodSchema<T>, query: unknown): T {
        return this.validateAndTransform(schema, query);
    }

    static validateBody<T>(schema: z.ZodSchema<T>, body: unknown): T {
        return this.validateAndTransform(schema, body);
    }

    static validateParams<T>(schema: z.ZodSchema<T>, params: unknown): T {
        return this.validateAndTransform(schema, params);
    }
}