export const appConfig = {
    port: parseInt(process.env.PORT || '3003', 10),
    environment: process.env.NODE_ENV || 'development',
    serviceName: 'field-crop-service',
    version: process.env.npm_package_version || '1.0.0',
    buildTime: process.env.BUILD_TIME || new Date().toISOString(),
    gitSha: process.env.GIT_SHA || 'unknown',
};