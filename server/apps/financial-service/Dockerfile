# Multi-stage Dockerfile for Financial Service
FROM node:20-alpine AS base

# Set working directory


# Set working directory
WORKDIR /app

# Copy workspace files
COPY package.json package-lock.json ./
COPY turbo.json ./
COPY tsconfig.base.json ./

# Copy service-specific files
COPY server/apps/financial-service/package.json ./server/apps/financial-service/
COPY server/apps/financial-service/tsconfig.json ./server/apps/financial-service/

# Install dependencies
RUN npm ci

# Development stage
FROM base AS development
COPY server/apps/financial-service ./server/apps/financial-service
WORKDIR /app/server/apps/financial-service
EXPOSE 3005
CMD ["npm", "run", "start:dev"]

# Build stage
FROM base AS builder
COPY server/apps/financial-service ./server/apps/financial-service
WORKDIR /app/server/apps/financial-service
RUN npm run build

# Production stage
FROM node:20-alpine AS production

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nestjs -u 1001

# Install pnpm


WORKDIR /app

# Copy package files
COPY --from=builder /app/package.json ./
COPY --from=builder /app/package-lock.json ./
COPY --from=builder /app/server/apps/financial-service/package.json ./server/apps/financial-service/

# Install production dependencies only
RUN npm ci --omit=dev

# Copy built application
COPY --from=builder /app/server/apps/financial-service/dist ./server/apps/financial-service/dist

# Change ownership to non-root user
RUN chown -R nestjs:nodejs /app
USER nestjs

WORKDIR /app/server/apps/financial-service

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3005/health', (res) => process.exit(res.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))"

EXPOSE 3005
CMD ["node", "dist/main"]





