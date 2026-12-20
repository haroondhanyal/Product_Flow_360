CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE "workspace" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "name" VARCHAR(120) NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "workspace_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "app_user" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "email" VARCHAR(320) NOT NULL,
  "display_name" VARCHAR(160) NOT NULL,
  "password_hash" TEXT NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "app_user_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "app_user_email_key" ON "app_user"("email");

CREATE TABLE "workspace_member" (
  "workspace_id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "role" VARCHAR(40) NOT NULL,
  CONSTRAINT "workspace_member_pkey" PRIMARY KEY ("workspace_id", "user_id"),
  CONSTRAINT "workspace_member_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "workspace_member_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "app_user"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "workspace_member_user_id_idx" ON "workspace_member"("user_id");

CREATE TABLE "entity_record" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "workspace_id" UUID NOT NULL,
  "project_id" UUID,
  "entity_type" VARCHAR(40) NOT NULL,
  "title" VARCHAR(160) NOT NULL,
  "status" VARCHAR(80) NOT NULL,
  "payload" JSONB NOT NULL DEFAULT '{}',
  "created_by" UUID NOT NULL,
  "updated_by" UUID NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "entity_record_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "entity_record_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "entity_record_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "app_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "entity_record_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "app_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "entity_workspace_type_updated" ON "entity_record"("workspace_id", "entity_type", "updated_at" DESC);
CREATE INDEX "entity_project_updated" ON "entity_record"("project_id", "updated_at" DESC);

CREATE TABLE "audit_event" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "workspace_id" UUID NOT NULL,
  "actor_id" UUID NOT NULL,
  "entity_id" UUID NOT NULL,
  "action" VARCHAR(40) NOT NULL,
  "before" JSONB,
  "after" JSONB,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "audit_event_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "audit_event_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "audit_event_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "app_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "audit_event_entity_id_fkey" FOREIGN KEY ("entity_id") REFERENCES "entity_record"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "audit_entity_created" ON "audit_event"("entity_id", "created_at" DESC);
CREATE INDEX "audit_workspace_created" ON "audit_event"("workspace_id", "created_at" DESC);
