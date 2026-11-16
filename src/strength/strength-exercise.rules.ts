import {
    EXERCISE_DIFFICULTIES,
    STRENGTH_EXERCISE_TYPES,
    STRENGTH_TARGET_AREAS,
    EXERCISE_EQUIPMENT_LEVELS,
} from './strength-exercise.constants';

import type {
    ListStrengthExercisesInput,
    ExerciseEquipmentLevelValue,
    ExerciseDifficultyValue,
    StrengthExerciseTypeValue,
    StrengthTargetAreaValue,
} from './strength-exercise.types';

export function getCompatibleEquipmentLevels(
    equipmentLevel: ExerciseEquipmentLevelValue,
): ExerciseEquipmentLevelValue[] {
    switch (equipmentLevel) {
        case 'NONE':
            return ['NONE'];

        case 'MINIMAL':
            return ['NONE', 'MINIMAL'];

        case 'FULL':
            return ['NONE', 'MINIMAL', 'FULL'];
    }
}

export function validateListStrengthExercisesInput(
    input: ListStrengthExercisesInput,
): ListStrengthExercisesInput {
    if (!input || typeof input !== 'object') {
        throw new RangeError('Invalid exercise filter input.');
    }

    if (
        !EXERCISE_EQUIPMENT_LEVELS.some(
            (value) => value === input.equipmentLevel,
        )
    ) {
        throw new RangeError('Invalid equipment level.');
    }

    if (
        input.difficulty !== undefined &&
        !EXERCISE_DIFFICULTIES.some(
            (value) => value === input.difficulty,
        )
    ) {
        throw new RangeError('Invalid exercise difficulty.');
    }

    if (
        input.exerciseType !== undefined &&
        !STRENGTH_EXERCISE_TYPES.some(
            (value) => value === input.exerciseType,
        )
    ) {
        throw new RangeError('Invalid exercise type.');
    }

    let targetAreas: StrengthTargetAreaValue[] | undefined;

    if (input.targetAreas !== undefined) {
        if (!Array.isArray(input.targetAreas)) {
            throw new RangeError('Target areas must be an array.');
        }

        if (
            !input.targetAreas.every((area) =>
                STRENGTH_TARGET_AREAS.some(
                    (valid) => valid === area,
                ),
            )
        ) {
            throw new RangeError('Invalid exercise target area.');
        }

        if (new Set(input.targetAreas).size !== input.targetAreas.length) {
            throw new RangeError('Target areas cannot contain duplicates.');
        }

        targetAreas = [...input.targetAreas];
    }

    return {
        equipmentLevel:
            input.equipmentLevel as ExerciseEquipmentLevelValue,
        difficulty:
            input.difficulty as ExerciseDifficultyValue | undefined,
        exerciseType:
            input.exerciseType as StrengthExerciseTypeValue | undefined,
        targetAreas,
    };
}