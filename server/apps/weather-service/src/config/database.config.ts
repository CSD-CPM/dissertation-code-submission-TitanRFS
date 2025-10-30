import { registerAs } from '@nestjs/config';

export default registerAs('database', () => ({
    mongodb: {
        uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/agri-weather',
        options: {
            maxPoolSize: 10,
            serverSelectionTimeoutMS: 5000,
            socketTimeoutMS: 45000,
            bufferCommands: false,
        },
    },
}));