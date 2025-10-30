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

  // JWT
  jwt: {
    publicKey: string;
    privateKey: string;
    issuer: string;
    accessTokenExpiry: string;
    refreshTokenExpiry: string;
  };

  // Security
  security: {
    maxLoginAttempts: number;
    lockoutDuration: number; // minutes
    passwordMinLength: number;
  };

  // Logging
  logging: {
    level: string;
  };
}

// Re-export database config
export { createDatabaseConfig } from './database.config';

export const loadAppConfig = (): AppConfig => ({
  port: parseInt(process.env.PORT || '3001'),
  nodeEnv: process.env.NODE_ENV || 'development',
  serviceName: 'auth-user-service',
  serviceVersion: process.env.SERVICE_VERSION || '1.0.0',

  database: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    username: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || 'password',
    name: process.env.DB_NAME || 'auth_service',
    ssl: process.env.DB_SSL === 'true',
    logging: process.env.DB_LOGGING === 'true',
  },

  jwt: {
    publicKey: process.env.JWT_PUBLIC_KEY || process.env.JWT_SECRET || 'fallback-key',
    privateKey: process.env.JWT_PRIVATE_KEY || process.env.JWT_SECRET || 'fallback-key',
    issuer: process.env.JWT_ISSUER || 'auth-user-service',
    accessTokenExpiry: process.env.JWT_ACCESS_EXPIRY || '15m',
    refreshTokenExpiry: process.env.JWT_REFRESH_EXPIRY || '7d',
  },

  security: {
    maxLoginAttempts: parseInt(process.env.MAX_LOGIN_ATTEMPTS || '5'),
    lockoutDuration: parseInt(process.env.LOCKOUT_DURATION || '30'),
    passwordMinLength: parseInt(process.env.PASSWORD_MIN_LENGTH || '8'),
  },

  logging: {
    level: process.env.LOG_LEVEL || 'info',
  },
});