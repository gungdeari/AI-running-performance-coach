/*
  Warnings:

  - A unique constraint covering the columns `[id,userId]` on the table `Activity` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "WorkoutDifficulty" AS ENUM ('EASY', 'MODERATE', 'HARD', 'VERY_HARD');

-- CreateEnum
CREATE TYPE "PerceivedResponse" AS ENUM ('BETTER_THAN_EXPECTED', 'AS_EXPECTED', 'WORSE_THAN_EXPECTED');

-- CreateTable
CREATE TABLE "ActivityFeedback" (
    "id" UUID NOT NULL,
    "activityId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "rpe" INTEGER,
    "legFatigue" INTEGER,
    "workoutDifficulty" "WorkoutDifficulty",
    "perceivedResponse" "PerceivedResponse",
    "notes" VARCHAR(500),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "ActivityFeedback_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ActivityFeedback_userId_updatedAt_idx" ON "ActivityFeedback"("userId", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ActivityFeedback_activityId_userId_key" ON "ActivityFeedback"("activityId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "Activity_id_userId_key" ON "Activity"("id", "userId");

-- AddForeignKey
ALTER TABLE "ActivityFeedback" ADD CONSTRAINT "ActivityFeedback_activityId_userId_fkey" FOREIGN KEY ("activityId", "userId") REFERENCES "Activity"("id", "userId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivityFeedback" ADD CONSTRAINT "ActivityFeedback_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Ensure RPE is between 1 and 10.
ALTER TABLE "ActivityFeedback"
ADD CONSTRAINT "ActivityFeedback_rpe_check"
CHECK (
    "rpe" IS NULL
    OR ("rpe" >= 1 AND "rpe" <= 10)
);

-- Ensure leg fatigue is between 1 and 10.
ALTER TABLE "ActivityFeedback"
ADD CONSTRAINT "ActivityFeedback_legFatigue_check"
CHECK (
    "legFatigue" IS NULL
    OR ("legFatigue" >= 1 AND "legFatigue" <= 10)
);