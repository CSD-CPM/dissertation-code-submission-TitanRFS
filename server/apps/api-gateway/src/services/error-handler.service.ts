import { Injectable } from '@nestjs/common';
import { logger } from '../utils/logger';

export interface StandardError {
  code: string;
  message: string;
  details?: any;
  traceId: string;
}

export interface ErrorContext {
  traceId?: string;
  userId?: string;
  tenantId?: string;
  path?: string;
  method?: string;
  service?: string;
}

@Injectable()
export class ErrorHandlerService {
  private readonly logger = logger.child({ service: 'ErrorHandlerService' });

  /**
   * Normalize error from downstream service
   */
  normalizeError(error: any, context: ErrorContext): StandardError {
    const traceId = context.traceId || 'unknown';

    // If error is already in standard format
    if (error?.error?.code && error?.error?.message) {
      return {
        ...error.error,
        traceId,
      };
    }

    // Handle different error types
    if (error?.response?.data?.error) {
      // Downstream service error
      return {
        code: error.response.data.error.code || 'DOWNSTREAM_ERROR',
        message: error.response.data.error.message || 'Downstream service error',
        details: error.response.data.error.details,
        traceId,
      };
    }

    if (error?.response?.data?.message) {
      // Simple error message from downstream
      return {
        code: 'DOWNSTREAM_ERROR',
        message: error.response.data.message,
        details: error.response.data,
        traceId,
      };
    }

    if (error?.message) {
      // Generic error with message
      return {
        code: this.getErrorCodeFromMessage(error.message),
        message: error.message,
        traceId,
      };
    }

    // Unknown error format
    return {
      code: 'UNKNOWN_ERROR',
      message: 'An unexpected error occurred',
      traceId,
    };
  }

  /**
   * Map HTTP status codes to error responses
   */
  createErrorFromStatus(status: number, context: ErrorContext): StandardError {
    const traceId = context.traceId || 'unknown';

    const statusErrorMap: Record<number, { code: string; message: string }> = {
      400: { code: 'BAD_REQUEST', message: 'Bad request' },
      401: { code: 'UNAUTHORIZED', message: 'Authentication required' },
      403: { code: 'FORBIDDEN', message: 'Access denied' },
      404: { code: 'NOT_FOUND', message: 'Resource not found' },
      405: { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed' },
      409: { code: 'CONFLICT', message: 'Resource conflict' },
      422: { code: 'UNPROCESSABLE_ENTITY', message: 'Validation failed' },
      429: { code: 'RATE_LIMITED', message: 'Too many requests' },
      500: { code: 'INTERNAL_ERROR', message: 'Internal server error' },
      502: { code: 'BAD_GATEWAY', message: 'Bad gateway' },
      503: { code: 'SERVICE_UNAVAILABLE', message: 'Service unavailable' },
      504: { code: 'GATEWAY_TIMEOUT', message: 'Gateway timeout' },
    };

    const errorInfo = statusErrorMap[status] || {
      code: 'UNKNOWN_ERROR',
      message: 'Unknown error',
    };

    return {
      code: errorInfo.code,
      message: errorInfo.message,
      traceId,
    };
  }

  /**
   * Log error with context
   */
  logError(error: any, context: ErrorContext): void {
    const logContext = {
      traceId: context.traceId,
      userId: context.userId,
      tenantId: context.tenantId,
      path: context.path,
      method: context.method,
      service: context.service,
    };

    if (error?.response?.status >= 500) {
      // Server errors
      this.logger.error('Server error occurred', error, logContext);
    } else if (error?.response?.status >= 400) {
      // Client errors
      this.logger.warn('Client error occurred', {
        ...logContext,
        status: error.response.status,
        message: error.message,
      });
    } else {
      // Other errors
      this.logger.error('Unexpected error occurred', error, logContext);
    }
  }

  /**
   * Create validation error response
   */
  createValidationError(
    errors: Array<{ field: string; message: string; code: string }>,
    traceId: string,
  ): StandardError {
    return {
      code: 'VALIDATION_ERROR',
      message: 'Validation failed',
      details: { errors },
      traceId,
    };
  }

  /**
   * Create rate limit error response
   */
  createRateLimitError(
    retryAfter: number,
    limit: number,
    remaining: number,
    traceId: string,
  ): StandardError {
    return {
      code: 'RATE_LIMITED',
      message: 'Too many requests',
      details: {
        retryAfter,
        limit,
        remaining,
      },
      traceId,
    };
  }

  /**
   * Create service unavailable error
   */
  createServiceUnavailableError(serviceName: string, traceId: string): StandardError {
    return {
      code: 'SERVICE_UNAVAILABLE',
      message: `Service ${serviceName} is currently unavailable`,
      details: { service: serviceName },
      traceId,
    };
  }

  /**
   * Get error code from error message
   */
  private getErrorCodeFromMessage(message: any): string {
    const messageCodeMap: Record<string, string> = {
      'unauthorized': 'UNAUTHORIZED',
      'forbidden': 'FORBIDDEN',
      'not found': 'NOT_FOUND',
      'validation': 'VALIDATION_ERROR',
      'timeout': 'TIMEOUT',
      'connection': 'CONNECTION_ERROR',
      'unavailable': 'SERVICE_UNAVAILABLE',
    };

    // Ensure message is a string before calling toLowerCase
    const messageStr = typeof message === 'string' ? message : String(message || '');
    const lowerMessage = messageStr.toLowerCase();
    
    for (const [keyword, code] of Object.entries(messageCodeMap)) {
      if (lowerMessage.includes(keyword)) {
        return code;
      }
    }

    return 'UNKNOWN_ERROR';
  }

  /**
   * Check if error should be retried
   */
  shouldRetry(error: any): boolean {
    if (!error?.response?.status) {
      return true; // Network errors should be retried
    }

    const status = error.response.status;
    
    // Retry on server errors but not client errors
    return status >= 500 || status === 429; // Include rate limiting for retry
  }

  /**
   * Get retry delay in milliseconds
   */
  getRetryDelay(attempt: number, maxDelay: number = 5000): number {
    // Exponential backoff with jitter
    const baseDelay = Math.min(1000 * Math.pow(2, attempt), maxDelay);
    const jitter = Math.random() * 0.1 * baseDelay;
    return Math.floor(baseDelay + jitter);
  }
}