# Multi-stage Dockerfile for Field Crop Service (with PostGIS support)
FROM node:20-alpine AS base

# Set working directory


# Set working directory
WORKDIR /app

# Copy workspace files
COPY package.json package-lock.json ./
COPY turbo.json ./
COPY tsconfig.base.json ./

# Copy service-specific files
COPY server/apps/field-crop-service/package.json ./server/apps/field-crop-service/
COPY server/apps/field-crop-service/tsconfig.json ./server/apps/field-crop-service/

# Install dependencies
RUN npm ci

# Development stage
FROM base AS development
COPY server/apps/field-crop-service ./server/apps/field-crop-service
WORKDIR /app/server/apps/field-crop-service
EXPOSE 3002
CMD ["npm", "run", "start:dev"]

# Build stage
FROM base AS builder
COPY server/apps/field-crop-service ./server/apps/field-crop-service
WORKDIR /app/server/apps/field-crop-service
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
COPY --from=builder /app/server/apps/field-crop-service/package.json ./server/apps/field-crop-service/

# Install production dependencies only
RUN npm ci --omit=dev

# Copy built application
COPY --from=builder /app/server/apps/field-crop-service/dist ./server/apps/field-crop-service/dist

# Change ownership to non-root user
RUN chown -R nestjs:nodejs /app
USER nestjs

WORKDIR /app/server/apps/field-crop-service

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3002/health', (res) => process.exit(res.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))"

EXPOSE 3002
CMD ["node", "dist/main"]





