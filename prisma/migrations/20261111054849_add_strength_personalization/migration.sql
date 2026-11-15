-- CreateEnum
CREATE TYPE "StrengthDay" AS ENUM ('MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY');

-- CreateEnum
CREATE TYPE "StrengthIntensity" AS ENUM ('LOW', 'MODERATE', 'HIGH');

-- CreateEnum
CREATE TYPE "EquipmentLevel" AS ENUM ('NONE', 'MINIMAL', 'FULL');

-- CreateEnum
CREATE TYPE "ExerciseDifficulty" AS ENUM ('EASY', 'MODERATE', 'HARD');

-- CreateEnum
CREATE TYPE "StrengthExerciseType" AS ENUM ('STRENGTH', 'MOBILITY', 'STABILITY');

-- CreateEnum
CREATE TYPE "StrengthTargetArea" AS ENUM ('GLUTES', 'QUADRICEPS', 'HAMSTRINGS', 'CALVES', 'CORE', 'HIP_STABILIZERS', 'ANKLES', 'UPPER_BODY', 'FULL_BODY');

-- CreateTable
CREATE TABLE "StrengthPreference" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "preferredDays" "StrengthDay"[],
    "sessionDurationMin" INTEGER NOT NULL,
    "sessionDurationMax" INTEGER NOT NULL,
    "intensity" "StrengthIntensity" NOT NULL,
    "equipmentLevel" "EquipmentLevel" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "StrengthPreference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StrengthExercise" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(100) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "description" VARCHAR(1000) NOT NULL,
    "targetAreas" "StrengthTargetArea"[],
    "difficulty" "ExerciseDifficulty" NOT NULL,
    "equipmentRequirement" "EquipmentLevel" NOT NULL,
    "exerciseType" "StrengthExerciseType" NOT NULL,
    "defaultSets" INTEGER,
    "defaultReps" INTEGER,
    "defaultDurationSeconds" INTEGER,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "StrengthExercise_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StrengthPreference_userId_key" ON "StrengthPreference"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "StrengthExercise_slug_key" ON "StrengthExercise"("slug");

-- CreateIndex
CREATE INDEX "StrengthExercise_isActive_difficulty_idx" ON "StrengthExercise"("isActive", "difficulty");

-- CreateIndex
CREATE INDEX "StrengthExercise_isActive_exerciseType_idx" ON "StrengthExercise"("isActive", "exerciseType");

-- AddForeignKey
ALTER TABLE "StrengthPreference" ADD CONSTRAINT "StrengthPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Add business-rule constraints

ALTER TABLE "StrengthPreference"
ADD CONSTRAINT "StrengthPreference_duration_check"
CHECK (
    "sessionDurationMin" > 0
    AND "sessionDurationMax" <= 120
    AND "sessionDurationMin" <= "sessionDurationMax"
);

ALTER TABLE "StrengthPreference"
ADD CONSTRAINT "StrengthPreference_days_check"
CHECK (
    NOT "isActive"
    OR cardinality("preferredDays") >= 1
);

ALTER TABLE "StrengthExercise"
ADD CONSTRAINT "StrengthExercise_sets_reps_check"
CHECK (
    ("defaultSets" IS NULL AND "defaultReps" IS NULL)
    OR
    ("defaultSets" IS NOT NULL AND "defaultReps" IS NOT NULL)
);

ALTER TABLE "StrengthExercise"
ADD CONSTRAINT "StrengthExercise_prescription_check"
CHECK (
    (
        "defaultSets" IS NOT NULL
        AND "defaultReps" IS NOT NULL
        AND "defaultDurationSeconds" IS NULL
    )
    OR
    (
        "defaultSets" IS NULL
        AND "defaultReps" IS NULL
        AND "defaultDurationSeconds" IS NOT NULL
    )
);

ALTER TABLE "StrengthExercise"
ADD CONSTRAINT "StrengthExercise_prescription_positive_check"
CHECK (
    ("defaultSets" IS NULL OR "defaultSets" > 0)
    AND ("defaultReps" IS NULL OR "defaultReps" > 0)
    AND ("defaultDurationSeconds" IS NULL OR "defaultDurationSeconds" > 0)
);
