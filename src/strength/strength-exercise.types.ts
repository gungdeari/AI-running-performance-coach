import {
    EXERCISE_DIFFICULTIES,
    STRENGTH_EXERCISE_TYPES,
    STRENGTH_TARGET_AREAS,
    EXERCISE_EQUIPMENT_LEVELS,
} from './strength-exercise.constants';

export type ExerciseDifficultyValue =
    (typeof EXERCISE_DIFFICULTIES)[number];

export type StrengthExerciseTypeValue =
    (typeof STRENGTH_EXERCISE_TYPES)[number];

export type StrengthTargetAreaValue =
    (typeof STRENGTH_TARGET_AREAS)[number];

export type ExerciseEquipmentLevelValue =
    (typeof EXERCISE_EQUIPMENT_LEVELS)[number];

export interface StrengthExerciseFilter {
    difficulty?: ExerciseDifficultyValue;
    exerciseType?: StrengthExerciseTypeValue;
    targetAreas?: StrengthTargetAreaValue[];
}

export interface ListStrengthExercisesInput
    extends StrengthExerciseFilter {
    equipmentLevel: ExerciseEquipmentLevelValue;
}