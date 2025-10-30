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

    // Logging
    logging: {
        level: string;
    };
}

export const loadAppConfig = (): AppConfig => ({
    port: parseInt(process.env.PORT || '3005'),
    nodeEnv: process.env.NODE_ENV || 'development',
    serviceName: 'financial-service',
    serviceVersion: process.env.SERVICE_VERSION || '1.0.0',

    database: {
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '5432'),
        username: process.env.DB_USERNAME || 'postgres',
        password: process.env.DB_PASSWORD || 'password',
        name: process.env.DB_NAME || 'financial_service',
        ssl: process.env.DB_SSL === 'true',
        logging: process.env.DB_LOGGING === 'true',
    },

    logging: {
        level: process.env.LOG_LEVEL || 'info',
    },
});