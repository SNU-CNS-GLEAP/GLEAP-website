-- Additive only. Unexpected objects must fail, never overwrite a colleague’s changes.
ALTER TABLE "member_access"
  ADD COLUMN "invited_name" text,
  ADD COLUMN "roster_id" text CONSTRAINT "member_access_roster_id_unique" UNIQUE,
  ADD COLUMN "invite_hash" text CONSTRAINT "member_access_invite_hash_unique" UNIQUE,
  ADD COLUMN "invite_expires_at" timestamp with time zone,
  ADD COLUMN "invite_status" text,
  ADD COLUMN "invite_requested_at" timestamp with time zone,
  ADD COLUMN "verified_user_id" text CONSTRAINT "member_access_verified_user_id_unique" UNIQUE,
  ADD COLUMN "verified_at" timestamp with time zone,
  ADD COLUMN "suspended_at" timestamp with time zone;
--> statement-breakpoint
ALTER TABLE "member_profiles" ADD COLUMN "publish_links" boolean DEFAULT false NOT NULL;
