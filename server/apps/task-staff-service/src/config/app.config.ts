export interface AppConfig {
    port: number;
    nodeEnv: string;
    serviceName: string;
    serviceVersion: string;

    // Database
    database: {
        host: string;
        port: number;
        username: string;
        password: string;
        name: string;
        ssl: boolean;
        logging: boolean;
    };

    // Redis
    redis: {
        host: string;
        port: number;
        password?: string;
        db: number;
    };

    // External Services
    services: {
        notificationService: string;
    };

    // Logging
    logging: {
        level: string;
    };
}

export const loadAppConfig = (): AppConfig => ({
    port: parseInt(process.env.PORT || '3003'),
    nodeEnv: process.env.NODE_ENV || 'development',
    serviceName: 'task-staff-service',
    serviceVersion: process.env.SERVICE_VERSION || '1.0.0',

    database: {
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '5432'),
        username: process.env.DB_USERNAME || 'postgres',
        password: process.env.DB_PASSWORD || 'password',
        name: process.env.DB_NAME || 'task_staff_service',
        ssl: process.env.DB_SSL === 'true',
        logging: process.env.DB_LOGGING === 'true',
    },

    redis: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379'),
        password: process.env.REDIS_PASSWORD,
        db: parseInt(process.env.REDIS_DB || '0'),
    },

    services: {
        notificationService: process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3006',
    },

    logging: {
        level: process.env.LOG_LEVEL || 'info',
    },
});