ALTER TABLE "users"
ADD COLUMN "recommendation_preferences" JSONB,
ADD COLUMN "preferences_completed_at" TIMESTAMP(3);
