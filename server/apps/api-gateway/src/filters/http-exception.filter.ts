import { ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';
import { FastifyReply, FastifyRequest } from 'fastify';
import { logger } from '../utils/logger';

/**
 * Global exception filter to handle all HTTP exceptions
 * and ensure CORS headers are present on error responses
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = logger.child({ filter: 'HttpExceptionFilter' });

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const reply = ctx.getResponse<FastifyReply>();
    const request = ctx.getRequest<FastifyRequest>();

    // Determine status code
    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    // Get error response
    let errorResponse: any;
    if (exception instanceof HttpException) {
      errorResponse = exception.getResponse();
    } else {
      errorResponse = {
        statusCode: status,
        message: 'Internal server error',
        error: 'Internal Server Error',
      };
    }

    // Ensure consistent error format
    const formattedError = {
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
      ...(typeof errorResponse === 'string' 
        ? { message: errorResponse } 
        : errorResponse),
    };

    // Log the error
    this.logger.error(
      'Exception caught by global filter',
      exception instanceof Error ? exception : undefined,
      {
        statusCode: status,
        path: request.url,
        method: request.method,
        errorMessage: exception instanceof Error ? exception.message : String(exception),
      }
    );

    // Send the error response using raw Fastify reply
    // Note: CORS headers are automatically handled by @fastify/cors plugin
    reply.raw.statusCode = status;
    reply.raw.setHeader('Content-Type', 'application/json');
    reply.raw.end(JSON.stringify(formattedError));
  }
}

