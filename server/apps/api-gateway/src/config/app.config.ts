export interface AppConfig {
  port: number;
  nodeEnv: string;
  serviceName: string;
  serviceVersion: string;
  
  // CORS
  cors: {
    origin: string[];
    credentials: boolean;
  };
  
  // Rate limiting
  rateLimit: {
    windowMs: number;
    max: number;
    message: string;
  };
  
  // Service URLs
  services: {
    authService: string;
    fieldCropService: string;
    taskStaffService: string;
    equipmentInventoryService: string;
    financialService: string;
    notificationService: string;
    weatherService: string;
  };
  
  // Redis
  redis: {
    url: string;
  };
  
  // Timeouts
  timeouts: {
    service: number;
    auth: number;
  };
  
  // Logging
  logging: {
    level: string;
  };
}

export const loadAppConfig = (): AppConfig => ({
  port: parseInt(process.env.PORT || '3000'),
  nodeEnv: process.env.NODE_ENV || 'development',
  serviceName: 'api-gateway',
  serviceVersion: process.env.SERVICE_VERSION || '1.0.0',
  
  cors: {
    origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3000'],
    credentials: true,
  },
  
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'), // 15 minutes
    max: parseInt(process.env.RATE_LIMIT_MAX || '100'), // 100 requests per window
    message: 'Too many requests from this IP, please try again later.',
  },
  
  services: {
    authService: process.env.AUTH_SERVICE_URL || 'http://auth-user-service:3001',
    fieldCropService: process.env.FIELD_CROP_SERVICE_URL || 'http://field-crop-service:3002',
    taskStaffService: process.env.TASK_STAFF_SERVICE_URL || 'http://task-staff-service:3003',
    equipmentInventoryService: process.env.EQUIPMENT_INVENTORY_SERVICE_URL || 'http://equipment-inventory-service:3004',
    financialService: process.env.FINANCIAL_SERVICE_URL || 'http://financial-service:3005',
    notificationService: process.env.NOTIFICATION_SERVICE_URL || 'http://notification-service:3006',
    weatherService: process.env.WEATHER_SERVICE_URL || 'http://weather-service:3007',
  },
  
  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
  },
  
  timeouts: {
    service: parseInt(process.env.SERVICE_TIMEOUT || '10000'),
    auth: parseInt(process.env.AUTH_TIMEOUT || '5000'),
  },
  
  logging: {
    level: process.env.LOG_LEVEL || 'info',
  },
});