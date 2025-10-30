# Multi-stage Dockerfile for API Gateway (Fastify + Redis)
FROM node:20-alpine AS base

# Set working directory


# Set working directory
WORKDIR /app

# Copy workspace files
COPY package.json package-lock.json ./
COPY turbo.json ./
COPY tsconfig.base.json ./

# Copy service-specific files
COPY server/apps/api-gateway/package.json ./server/apps/api-gateway/
COPY server/apps/api-gateway/tsconfig.json ./server/apps/api-gateway/

# Install dependencies
RUN npm ci

# Development stage
FROM base AS development
COPY server/apps/api-gateway ./server/apps/api-gateway
WORKDIR /app/server/apps/api-gateway
EXPOSE 3000
CMD ["npm", "run", "start:dev"]

# Build stage
FROM base AS builder
COPY server/apps/api-gateway ./server/apps/api-gateway
WORKDIR /app/server/apps/api-gateway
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
COPY --from=builder /app/server/apps/api-gateway/package.json ./server/apps/api-gateway/

# Install production dependencies only
RUN npm ci --omit=dev

# Copy built application
COPY --from=builder /app/server/apps/api-gateway/dist ./server/apps/api-gateway/dist

# Change ownership to non-root user
RUN chown -R nestjs:nodejs /app
USER nestjs

WORKDIR /app/server/apps/api-gateway

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/health', (res) => process.exit(res.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))"

EXPOSE 3000
CMD ["node", "dist/main"]





