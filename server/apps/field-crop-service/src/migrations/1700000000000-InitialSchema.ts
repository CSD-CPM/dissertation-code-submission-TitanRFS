import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1700000000000 implements MigrationInterface {
  name = 'InitialSchema1700000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Enable PostGIS extension
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "postgis"`);
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);

    // Create fields table
    await queryRunner.query(`
      CREATE TABLE "fields" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "tenantId" uuid NOT NULL,
        "name" character varying(100) NOT NULL,
        "geom" geometry(Polygon,4326) NOT NULL,
        "areaHa" numeric(10,2) NOT NULL,
        "soilType" character varying(50),
        "metadata" jsonb,
        CONSTRAINT "PK_fields" PRIMARY KEY ("id")
      )
    `);

    // Create crops table
    await queryRunner.query(`
      CREATE TABLE "crops" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "tenantId" uuid NOT NULL,
        "name" character varying(100) NOT NULL,
        "description" character varying(500),
        "category" character varying(50),
        "metadata" jsonb,
        CONSTRAINT "PK_crops" PRIMARY KEY ("id")
      )
    `);

    // Create varieties table
    await queryRunner.query(`
      CREATE TABLE "varieties" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "cropId" uuid NOT NULL,
        "name" character varying(100) NOT NULL,
        "description" character varying(500),
        "maturityDays" integer,
        "yieldPotential" numeric(10,2),
        "metadata" jsonb,
        CONSTRAINT "PK_varieties" PRIMARY KEY ("id")
      )
    `);

    // Create crop_schedules table
    await queryRunner.query(`
      CREATE TYPE "crop_schedule_status_enum" AS ENUM('PLANNED', 'PLANTED', 'GROWING', 'HARVESTED', 'CANCELLED');
      CREATE TABLE "crop_schedules" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "tenantId" uuid NOT NULL,
        "fieldId" uuid NOT NULL,
        "cropId" uuid NOT NULL,
        "varietyId" uuid,
        "season" character varying(50) NOT NULL,
        "plantingDate" TIMESTAMP WITH TIME ZONE NOT NULL,
        "expectedHarvestDate" TIMESTAMP WITH TIME ZONE NOT NULL,
        "actualHarvestDate" TIMESTAMP WITH TIME ZONE,
        "status" "crop_schedule_status_enum" NOT NULL DEFAULT 'PLANNED',
        "notes" character varying(1000),
        "metadata" jsonb,
        CONSTRAINT "PK_crop_schedules" PRIMARY KEY ("id")
      )
    `);

    // Create operations table
    await queryRunner.query(`
      CREATE TYPE "operation_type_enum" AS ENUM('PLANTING', 'IRRIGATION', 'FERTILIZATION', 'PESTICIDE', 'HARVEST', 'OTHER');
      CREATE TABLE "operations" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "tenantId" uuid NOT NULL,
        "scheduleId" uuid NOT NULL,
        "type" "operation_type_enum" NOT NULL,
        "date" TIMESTAMP WITH TIME ZONE NOT NULL,
        "notes" character varying(1000),
        "cost" numeric(10,2),
        "duration" numeric(5,2),
        "weather" character varying(100),
        "metadata" jsonb,
        CONSTRAINT "PK_operations" PRIMARY KEY ("id")
      )
    `);

    // Create attachments table
    await queryRunner.query(`
      CREATE TABLE "attachments" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "operationId" uuid NOT NULL,
        "filename" character varying(255) NOT NULL,
        "mimeType" character varying(100) NOT NULL,
        "size" integer NOT NULL,
        "data" bytea NOT NULL,
        "metadata" jsonb,
        CONSTRAINT "PK_attachments" PRIMARY KEY ("id")
      )
    `);

    // Create indexes
    await queryRunner.query(`CREATE INDEX "IDX_fields_tenantId" ON "fields" ("tenantId")`);
    await queryRunner.query(`CREATE INDEX "IDX_fields_tenantId_name" ON "fields" ("tenantId", "name")`);
    await queryRunner.query(`CREATE INDEX "IDX_fields_geom" ON "fields" USING GIST ("geom")`);

    await queryRunner.query(`CREATE INDEX "IDX_crops_tenantId" ON "crops" ("tenantId")`);
    await queryRunner.query(`CREATE INDEX "IDX_crops_tenantId_name" ON "crops" ("tenantId", "name")`);

    await queryRunner.query(`CREATE INDEX "IDX_varieties_cropId" ON "varieties" ("cropId")`);

    await queryRunner.query(`CREATE INDEX "IDX_crop_schedules_tenantId" ON "crop_schedules" ("tenantId")`);
    await queryRunner.query(`CREATE INDEX "IDX_crop_schedules_tenantId_fieldId" ON "crop_schedules" ("tenantId", "fieldId")`);
    await queryRunner.query(`CREATE INDEX "IDX_crop_schedules_tenantId_cropId" ON "crop_schedules" ("tenantId", "cropId")`);
    await queryRunner.query(`CREATE INDEX "IDX_crop_schedules_tenantId_status" ON "crop_schedules" ("tenantId", "status")`);

    await queryRunner.query(`CREATE INDEX "IDX_operations_tenantId" ON "operations" ("tenantId")`);
    await queryRunner.query(`CREATE INDEX "IDX_operations_tenantId_scheduleId" ON "operations" ("tenantId", "scheduleId")`);
    await queryRunner.query(`CREATE INDEX "IDX_operations_tenantId_type" ON "operations" ("tenantId", "type")`);
    await queryRunner.query(`CREATE INDEX "IDX_operations_tenantId_date" ON "operations" ("tenantId", "date")`);

    await queryRunner.query(`CREATE INDEX "IDX_attachments_operationId" ON "attachments" ("operationId")`);

    // Add foreign key constraints
    await queryRunner.query(`
      ALTER TABLE "varieties" 
      ADD CONSTRAINT "FK_varieties_cropId" 
      FOREIGN KEY ("cropId") REFERENCES "crops"("id") ON DELETE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE "crop_schedules" 
      ADD CONSTRAINT "FK_crop_schedules_fieldId" 
      FOREIGN KEY ("fieldId") REFERENCES "fields"("id") ON DELETE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE "crop_schedules" 
      ADD CONSTRAINT "FK_crop_schedules_cropId" 
      FOREIGN KEY ("cropId") REFERENCES "crops"("id") ON DELETE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE "crop_schedules" 
      ADD CONSTRAINT "FK_crop_schedules_varietyId" 
      FOREIGN KEY ("varietyId") REFERENCES "varieties"("id") ON DELETE SET NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "operations" 
      ADD CONSTRAINT "FK_operations_scheduleId" 
      FOREIGN KEY ("scheduleId") REFERENCES "crop_schedules"("id") ON DELETE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE "attachments" 
      ADD CONSTRAINT "FK_attachments_operationId" 
      FOREIGN KEY ("operationId") REFERENCES "operations"("id") ON DELETE CASCADE
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign key constraints
    await queryRunner.query(`ALTER TABLE "attachments" DROP CONSTRAINT "FK_attachments_operationId"`);
    await queryRunner.query(`ALTER TABLE "operations" DROP CONSTRAINT "FK_operations_scheduleId"`);
    await queryRunner.query(`ALTER TABLE "crop_schedules" DROP CONSTRAINT "FK_crop_schedules_varietyId"`);
    await queryRunner.query(`ALTER TABLE "crop_schedules" DROP CONSTRAINT "FK_crop_schedules_cropId"`);
    await queryRunner.query(`ALTER TABLE "crop_schedules" DROP CONSTRAINT "FK_crop_schedules_fieldId"`);
    await queryRunner.query(`ALTER TABLE "varieties" DROP CONSTRAINT "FK_varieties_cropId"`);

    // Drop tables
    await queryRunner.query(`DROP TABLE "attachments"`);
    await queryRunner.query(`DROP TABLE "operations"`);
    await queryRunner.query(`DROP TYPE "operation_type_enum"`);
    await queryRunner.query(`DROP TABLE "crop_schedules"`);
    await queryRunner.query(`DROP TYPE "crop_schedule_status_enum"`);
    await queryRunner.query(`DROP TABLE "varieties"`);
    await queryRunner.query(`DROP TABLE "crops"`);
    await queryRunner.query(`DROP TABLE "fields"`);
  }
}