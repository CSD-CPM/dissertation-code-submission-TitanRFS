import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1700000000000 implements MigrationInterface {
  name = 'InitialSchema1700000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create permissions table
    await queryRunner.query(`
      CREATE TABLE "permissions" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "name" character varying(100) NOT NULL,
        "description" character varying(255),
        "resource" character varying(50) NOT NULL,
        "action" character varying(50) NOT NULL,
        CONSTRAINT "PK_920331560282b8bd21bb02290df" PRIMARY KEY ("id")
      )
    `);

    // Create unique index on permissions
    await queryRunner.query(`
      CREATE UNIQUE INDEX "IDX_permissions_resource_action" 
      ON "permissions" ("resource", "action")
    `);

    // Create users table
    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "tenantId" uuid NOT NULL,
        "email" character varying(255) NOT NULL,
        "passwordHash" character varying(255) NOT NULL,
        "firstName" character varying(100) NOT NULL,
        "lastName" character varying(100) NOT NULL,
        "status" character varying NOT NULL DEFAULT 'ACTIVE',
        "locale" character varying(10),
        "lastLoginAt" TIMESTAMP WITH TIME ZONE,
        "failedLoginAttempts" integer NOT NULL DEFAULT '0',
        "lockedUntil" TIMESTAMP WITH TIME ZONE,
        CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id")
      )
    `);

    // Create unique index on users
    await queryRunner.query(`
      CREATE UNIQUE INDEX "IDX_users_tenant_email" 
      ON "users" ("tenantId", "email")
    `);

    // Create roles table
    await queryRunner.query(`
      CREATE TABLE "roles" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "tenantId" uuid NOT NULL,
        "name" character varying(50) NOT NULL,
        "description" character varying(255),
        CONSTRAINT "PK_c1433d71a4838793a49dcad46ab" PRIMARY KEY ("id")
      )
    `);

    // Create unique index on roles
    await queryRunner.query(`
      CREATE UNIQUE INDEX "IDX_roles_tenant_name" 
      ON "roles" ("tenantId", "name")
    `);

    // Create user_roles table
    await queryRunner.query(`
      CREATE TABLE "user_roles" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "userId" uuid NOT NULL,
        "roleId" uuid NOT NULL,
        "assignedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "assignedBy" uuid NOT NULL,
        CONSTRAINT "PK_8acd5cf26ebd158416f477de799" PRIMARY KEY ("id")
      )
    `);

    // Create unique index on user_roles
    await queryRunner.query(`
      CREATE UNIQUE INDEX "IDX_user_roles_user_role" 
      ON "user_roles" ("userId", "roleId")
    `);

    // Create role_permissions table
    await queryRunner.query(`
      CREATE TABLE "role_permissions" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "roleId" uuid NOT NULL,
        "permissionId" uuid NOT NULL,
        "grantedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "grantedBy" uuid NOT NULL,
        CONSTRAINT "PK_25d24010f53bb80b78e412c9656" PRIMARY KEY ("id")
      )
    `);

    // Create unique index on role_permissions
    await queryRunner.query(`
      CREATE UNIQUE INDEX "IDX_role_permissions_role_permission" 
      ON "role_permissions" ("roleId", "permissionId")
    `);

    // Create refresh_tokens table
    await queryRunner.query(`
      CREATE TABLE "refresh_tokens" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "tenantId" uuid NOT NULL,
        "userId" uuid NOT NULL,
        "token" character varying(500) NOT NULL,
        "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL,
        "isRevoked" boolean NOT NULL DEFAULT false,
        "revokedAt" TIMESTAMP WITH TIME ZONE,
        "revokedBy" uuid,
        CONSTRAINT "PK_7d8bee0204106019488c4c50ffa" PRIMARY KEY ("id")
      )
    `);

    // Create unique index on refresh_tokens
    await queryRunner.query(`
      CREATE UNIQUE INDEX "IDX_refresh_tokens_token" 
      ON "refresh_tokens" ("token")
    `);

    // Create audit_logs table
    await queryRunner.query(`
      CREATE TABLE "audit_logs" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "tenantId" uuid NOT NULL,
        "actorId" uuid NOT NULL,
        "action" character varying(100) NOT NULL,
        "entityType" character varying(50) NOT NULL,
        "entityId" uuid,
        "oldValues" jsonb,
        "newValues" jsonb,
        "ipAddress" character varying(45),
        "userAgent" text,
        CONSTRAINT "PK_258afe8686e85a4c4d4d1a1b2d0" PRIMARY KEY ("id")
      )
    `);

    // Create indexes on audit_logs
    await queryRunner.query(`
      CREATE INDEX "IDX_audit_logs_tenant_actor" 
      ON "audit_logs" ("tenantId", "actorId")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_audit_logs_tenant_entity" 
      ON "audit_logs" ("tenantId", "entityType", "entityId")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_audit_logs_tenant_action" 
      ON "audit_logs" ("tenantId", "action")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_audit_logs_created_at" 
      ON "audit_logs" ("createdAt")
    `);

    // Add foreign key constraints
    await queryRunner.query(`
      ALTER TABLE "user_roles" 
      ADD CONSTRAINT "FK_user_roles_user" 
      FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE "user_roles" 
      ADD CONSTRAINT "FK_user_roles_role" 
      FOREIGN KEY ("roleId") REFERENCES "roles"("id") ON DELETE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE "role_permissions" 
      ADD CONSTRAINT "FK_role_permissions_role" 
      FOREIGN KEY ("roleId") REFERENCES "roles"("id") ON DELETE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE "role_permissions" 
      ADD CONSTRAINT "FK_role_permissions_permission" 
      FOREIGN KEY ("permissionId") REFERENCES "permissions"("id") ON DELETE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE "refresh_tokens" 
      ADD CONSTRAINT "FK_refresh_tokens_user" 
      FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE "audit_logs" 
      ADD CONSTRAINT "FK_audit_logs_actor" 
      FOREIGN KEY ("actorId") REFERENCES "users"("id")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign key constraints
    await queryRunner.query(`ALTER TABLE "audit_logs" DROP CONSTRAINT "FK_audit_logs_actor"`);
    await queryRunner.query(`ALTER TABLE "refresh_tokens" DROP CONSTRAINT "FK_refresh_tokens_user"`);
    await queryRunner.query(`ALTER TABLE "role_permissions" DROP CONSTRAINT "FK_role_permissions_permission"`);
    await queryRunner.query(`ALTER TABLE "role_permissions" DROP CONSTRAINT "FK_role_permissions_role"`);
    await queryRunner.query(`ALTER TABLE "user_roles" DROP CONSTRAINT "FK_user_roles_role"`);
    await queryRunner.query(`ALTER TABLE "user_roles" DROP CONSTRAINT "FK_user_roles_user"`);

    // Drop indexes
    await queryRunner.query(`DROP INDEX "IDX_audit_logs_created_at"`);
    await queryRunner.query(`DROP INDEX "IDX_audit_logs_tenant_action"`);
    await queryRunner.query(`DROP INDEX "IDX_audit_logs_tenant_entity"`);
    await queryRunner.query(`DROP INDEX "IDX_audit_logs_tenant_actor"`);
    await queryRunner.query(`DROP INDEX "IDX_refresh_tokens_token"`);
    await queryRunner.query(`DROP INDEX "IDX_role_permissions_role_permission"`);
    await queryRunner.query(`DROP INDEX "IDX_user_roles_user_role"`);
    await queryRunner.query(`DROP INDEX "IDX_roles_tenant_name"`);
    await queryRunner.query(`DROP INDEX "IDX_users_tenant_email"`);
    await queryRunner.query(`DROP INDEX "IDX_permissions_resource_action"`);

    // Drop tables
    await queryRunner.query(`DROP TABLE "audit_logs"`);
    await queryRunner.query(`DROP TABLE "refresh_tokens"`);
    await queryRunner.query(`DROP TABLE "role_permissions"`);
    await queryRunner.query(`DROP TABLE "user_roles"`);
    await queryRunner.query(`DROP TABLE "roles"`);
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`DROP TABLE "permissions"`);
  }
}