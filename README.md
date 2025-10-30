# AgriManager

A comprehensive agricultural management platform built as a microservices monorepo using NestJS, TypeScript, and Kubernetes.

## Architecture

AgriManager is built as a microservices architecture with the following services:

- **API Gateway**: Single entry point with authentication and routing
- **Auth & User Service**: User management, authentication, and RBAC
- **Field & Crop Service**: Geospatial field management and crop scheduling
- **Task & Staff Service**: Task assignment and staff management
- **Equipment & Inventory Service**: Asset and inventory tracking
- **Financial Service**: Accounting and financial reporting
- **Notification Service**: Multi-channel notifications (email, SMS, push)
- **Weather Service**: Weather data integration and alerts

## Technology Stack

- **Framework**: NestJS with TypeScript
- **Databases**: PostgreSQL (with PostGIS), MongoDB, Redis
- **Validation**: Zod schemas with type generation
- **Authentication**: JWT with RS256 signing
- **Containerization**: Docker with multi-stage builds
- **Orchestration**: Kubernetes (GKE Autopilot)
- **Monorepo**: Turborepo for workspace management

## Project Structure

```
agri-manager/
├── client/                    # Frontend applications
│   └── web/                   # React web client (future)
├── server/                    # Backend services
│   └── apps/                  # Standalone microservices
│       ├── api-gateway/       # Each service is completely independent
│       ├── auth-user-service/ # with its own dependencies, config,
│       ├── field-crop-service/# validation schemas, and utilities
│       ├── task-staff-service/
│       ├── equipment-inventory-service/
│       ├── financial-service/
│       ├── notification-service/
│       └── weather-service/
├── turbo.json                 # Turborepo configuration
└── package.json               # Root workspace configuration
```

Each service contains:
- `src/` - Service source code with its own validation schemas and utilities
- `package.json` - Service-specific dependencies (no shared packages)
- `tsconfig.json` - Service TypeScript configuration
- `Dockerfile` - Service containerization
- `.env.example` - Environment variables template
- `k8s/` - Kubernetes deployment manifests

## Getting Started

### Prerequisites

- Node.js 20+
- pnpm 8+
- Docker
- PostgreSQL (with PostGIS extension)
- MongoDB
- Redis

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd agri-manager
```

2. Install dependencies:
```bash
pnpm install
```

3. Build shared packages:
```bash
pnpm build
```

### Development

Start all services in development mode:
```bash
pnpm dev
```

Run tests:
```bash
pnpm test
```

Lint code:
```bash
pnpm lint
```

### Environment Variables

Each service requires specific environment variables. See the `.env.example` files in each service directory for required configuration.

Common variables:
- `NODE_ENV`: Environment (development, production)
- `PORT`: Service port
- `DATABASE_URL`: PostgreSQL connection string
- `MONGODB_URI`: MongoDB connection string
- `REDIS_URL`: Redis connection string
- `JWT_PUBLIC_KEY`: JWT public key for token verification
- `JWT_ISSUER`: JWT issuer identifier

## API Documentation

Each service exposes OpenAPI documentation at:
- `GET /v1/docs/json` - OpenAPI specification
- `GET /v1/docs` - Swagger UI (development only)

## Deployment

The application is designed for Kubernetes deployment with:
- Individual deployments for each service
- Horizontal Pod Autoscaling
- Network policies for security
- ConfigMaps and Secrets for configuration

See the `k8s/` directories in each service for deployment manifests.

## Contributing

1. Follow the established code style (ESLint + Prettier)
2. Write tests for new functionality
3. Update documentation as needed
4. Ensure all services build and tests pass

## License

[License information]