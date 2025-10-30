import * as winston from 'winston';

export interface LogContext {
  traceId?: string;
  userId?: string;
  tenantId?: string;
  service?: string;
  [key: string]: any;
}

class Logger {
  private logger: winston.Logger;

  constructor() {
    this.logger = winston.createLogger({
      level: process.env.LOG_LEVEL || 'info',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json(),
      ),
      defaultMeta: {
        service: 'api-gateway',
        environment: process.env.NODE_ENV || 'development',
      },
      transports: [
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.colorize(),
            winston.format.simple(),
          ),
        }),
      ],
    });
  }

  private formatMessage(message: string, context?: LogContext) {
    return {
      message,
      ...context,
    };
  }

  info(message: string, context?: LogContext) {
    this.logger.info(this.formatMessage(message, context));
  }

  error(message: string, error?: Error, context?: LogContext) {
    this.logger.error(this.formatMessage(message, { ...context, error: error?.stack }));
  }

  warn(message: string, context?: LogContext) {
    this.logger.warn(this.formatMessage(message, context));
  }

  debug(message: string, context?: LogContext) {
    this.logger.debug(this.formatMessage(message, context));
  }

  child(defaultContext: LogContext) {
    return new ChildLogger(this.logger, defaultContext);
  }
}

class ChildLogger {
  constructor(
    private logger: winston.Logger,
    private defaultContext: LogContext,
  ) { }

  private formatMessage(message: string, context?: LogContext) {
    return {
      message,
      ...this.defaultContext,
      ...context,
    };
  }

  info(message: string, context?: LogContext) {
    this.logger.info(this.formatMessage(message, context));
  }

  error(message: string, error?: Error, context?: LogContext) {
    this.logger.error(this.formatMessage(message, { ...context, error: error?.stack }));
  }

  warn(message: string, context?: LogContext) {
    this.logger.warn(this.formatMessage(message, context));
  }

  debug(message: string, context?: LogContext) {
    this.logger.debug(this.formatMessage(message, context));
  }
}

export const logger = new Logger();