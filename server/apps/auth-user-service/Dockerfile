# Multi-stage Dockerfile for Auth User Service
FROM node:20-alpine AS base

# Set working directory
WORKDIR /app

# Copy workspace files
COPY package.json package-lock.json ./
COPY turbo.json ./
COPY tsconfig.base.json ./

# Copy service-specific files
COPY server/apps/auth-user-service/package.json ./server/apps/auth-user-service/
COPY server/apps/auth-user-service/tsconfig.json ./server/apps/auth-user-service/

# Install dependencies
RUN npm ci

# Development stage
FROM base AS development
COPY server/apps/auth-user-service ./server/apps/auth-user-service
WORKDIR /app/server/apps/auth-user-service
EXPOSE 3001
CMD ["npm", "run", "start:dev"]

# Build stage
FROM base AS builder
COPY server/apps/auth-user-service ./server/apps/auth-user-service
WORKDIR /app/server/apps/auth-user-service
RUN npm run build

# Production stage
FROM node:20-alpine AS production

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nestjs -u 1001

WORKDIR /app

# Copy package files
COPY --from=builder /app/package.json ./
COPY --from=builder /app/package-lock.json ./
COPY --from=builder /app/server/apps/auth-user-service/package.json ./server/apps/auth-user-service/

# Install production dependencies only
RUN npm ci --omit=dev

# Copy built application
COPY --from=builder /app/server/apps/auth-user-service/dist ./server/apps/auth-user-service/dist

# Change ownership to non-root user
RUN chown -R nestjs:nodejs /app
USER nestjs

WORKDIR /app/server/apps/auth-user-service

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3001/v1/health/live', (res) => process.exit(res.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))"

EXPOSE 3001
CMD ["node", "dist/main"]
