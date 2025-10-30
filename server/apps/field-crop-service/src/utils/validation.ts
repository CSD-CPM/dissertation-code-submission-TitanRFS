import { PipeTransform, Injectable, ArgumentMetadata, BadRequestException } from '@nestjs/common';
import { ZodSchema, ZodError } from 'zod';

@Injectable()
export class ZodValidationPipe implements PipeTransform {
    constructor(private schema: ZodSchema) { }

    transform(value: any, metadata: ArgumentMetadata) {
        try {
            const parsedValue = this.schema.parse(value);
            return parsedValue;
        } catch (error) {
            if (error instanceof ZodError) {
                const errorMessages = error.errors.map(err => ({
                    field: err.path.join('.'),
                    message: err.message,
                }));
                throw new BadRequestException({
                    message: 'Validation failed',
                    errors: errorMessages,
                });
            }
            throw new BadRequestException('Validation failed');
        }
    }
}

export class ValidationHelper {
    static validateBody<T>(schema: ZodSchema<T>, body: unknown): T {
        try {
            return schema.parse(body);
        } catch (error) {
            if (error instanceof ZodError) {
                const errorMessages = error.errors.map(err => ({
                    field: err.path.join('.'),
                    message: err.message,
                }));
                throw new BadRequestException({
                    message: 'Validation failed',
                    errors: errorMessages,
                });
            }
            throw new BadRequestException('Validation failed');
        }
    }

    static validateQuery<T>(schema: ZodSchema<T>, query: unknown): T {
        try {
            return schema.parse(query);
        } catch (error) {
            if (error instanceof ZodError) {
                const errorMessages = error.errors.map(err => ({
                    field: err.path.join('.'),
                    message: err.message,
                }));
                throw new BadRequestException({
                    message: 'Invalid query parameters',
                    errors: errorMessages,
                });
            }
            throw new BadRequestException('Invalid query parameters');
        }
    }
}