-- CreateEnum
CREATE TYPE "TrainingGoalStatus" AS ENUM ('ACTIVE', 'ACHIEVED', 'CANCELLED', 'EXPIRED');

-- CreateTable
CREATE TABLE "TrainingGoal" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "targetDistanceM" DECIMAL(10,3) NOT NULL,
    "targetTimeSeconds" INTEGER,
    "eventName" VARCHAR(100),
    "eventDate" DATE,
    "status" "TrainingGoalStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "TrainingGoal_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TrainingGoal_userId_status_createdAt_idx" ON "TrainingGoal"("userId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "TrainingGoal_userId_eventDate_idx" ON "TrainingGoal"("userId", "eventDate");

-- AddForeignKey
ALTER TABLE "TrainingGoal" ADD CONSTRAINT "TrainingGoal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "TrainingGoal"
ADD CONSTRAINT "TrainingGoal_targetDistanceM_check"
CHECK (
    "targetDistanceM" IN (
        1000.000,
        1609.344,
        5000.000,
        10000.000,
        21097.500,
        42195.000
    )
);

ALTER TABLE "TrainingGoal"
ADD CONSTRAINT "TrainingGoal_targetTimeSeconds_check"
CHECK (
    "targetTimeSeconds" IS NULL
    OR "targetTimeSeconds" > 0
);

CREATE UNIQUE INDEX "TrainingGoal_one_active_per_user"
ON "TrainingGoal" ("userId")
WHERE "status" = 'ACTIVE';