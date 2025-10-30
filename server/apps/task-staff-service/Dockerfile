# Multi-stage Dockerfile for Task Staff Service
FROM node:20-alpine AS base

# Set working directory


# Set working directory
WORKDIR /app

# Copy workspace files
COPY package.json package-lock.json ./
COPY turbo.json ./
COPY tsconfig.base.json ./

# Copy service-specific files
COPY server/apps/task-staff-service/package.json ./server/apps/task-staff-service/
COPY server/apps/task-staff-service/tsconfig.json ./server/apps/task-staff-service/

# Install dependencies
RUN npm ci

# Development stage
FROM base AS development
COPY server/apps/task-staff-service ./server/apps/task-staff-service
WORKDIR /app/server/apps/task-staff-service
EXPOSE 3003
CMD ["npm", "run", "start:dev"]

# Build stage
FROM base AS builder
COPY server/apps/task-staff-service ./server/apps/task-staff-service
WORKDIR /app/server/apps/task-staff-service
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
COPY --from=builder /app/server/apps/task-staff-service/package.json ./server/apps/task-staff-service/

# Install production dependencies only
RUN npm ci --omit=dev

# Copy built application
COPY --from=builder /app/server/apps/task-staff-service/dist ./server/apps/task-staff-service/dist

# Change ownership to non-root user
RUN chown -R nestjs:nodejs /app
USER nestjs

WORKDIR /app/server/apps/task-staff-service

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3003/health', (res) => process.exit(res.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))"

EXPOSE 3003
CMD ["node", "dist/main"]





