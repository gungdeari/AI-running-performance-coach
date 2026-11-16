import {
    STRENGTH_DAYS,
    STRENGTH_INTENSITIES,
    EQUIPMENT_LEVELS,
    MAX_STRENGTH_SESSION_DURATION,
} from './strength-preference.constants';

import type {
    CreateStrengthPreferenceInput,
    UpdateStrengthPreferenceInput,
    StrengthDayValue,
    StrengthIntensityValue,
    EquipmentLevelValue,
} from './strength-preference.types';

function validatePreferredDays(
    days: unknown,
): StrengthDayValue[] {
    if (!Array.isArray(days)) {
        throw new RangeError('Preferred days must be an array.');
    }

    if (
        !days.every((day) =>
            STRENGTH_DAYS.some((valid) => valid === day),
        )
    ) {
        throw new RangeError('Invalid preferred day.');
    }

    if (new Set(days).size !== days.length) {
        throw new RangeError('Preferred days cannot contain duplicates.');
    }

    return [...days];
}

function validateDuration(
    value: unknown,
    fieldName: string,
): number {
    if (!Number.isSafeInteger(value) || (value as number) <= 0) {
        throw new RangeError(
            `${fieldName} must be a positive integer.`,
        );
    }

    if ((value as number) > MAX_STRENGTH_SESSION_DURATION) {
        throw new RangeError(
            `${fieldName} cannot exceed 120 minutes.`,
        );
    }

    return value as number;
}

function validateIntensity(
    value: unknown,
): StrengthIntensityValue {
    if (
        !STRENGTH_INTENSITIES.some((valid) => valid === value)
    ) {
        throw new RangeError('Invalid strength intensity.');
    }

    return value as StrengthIntensityValue;
}

function validateEquipmentLevel(
    value: unknown,
): EquipmentLevelValue {
    if (
        !EQUIPMENT_LEVELS.some((valid) => valid === value)
    ) {
        throw new RangeError('Invalid equipment level.');
    }

    return value as EquipmentLevelValue;
}

export function validateStrengthPreferenceInput(
    input: CreateStrengthPreferenceInput,
): CreateStrengthPreferenceInput {
    if (!input || typeof input !== 'object') {
        throw new RangeError('Invalid strength preference input.');
    }

    const preferredDays = validatePreferredDays(
        input.preferredDays,
    );

    const sessionDurationMin = validateDuration(
        input.sessionDurationMin,
        'Minimum session duration',
    );

    const sessionDurationMax = validateDuration(
        input.sessionDurationMax,
        'Maximum session duration',
    );

    if (sessionDurationMin > sessionDurationMax) {
        throw new RangeError(
            'Minimum duration cannot exceed maximum duration.',
        );
    }

    if (typeof input.isActive !== 'undefined' &&
        typeof input.isActive !== 'boolean') {
        throw new RangeError('isActive must be a boolean.');
    }

    const isActive = input.isActive ?? true;

    if (isActive && preferredDays.length === 0) {
        throw new RangeError(
            'Active strength preference requires at least one preferred day.',
        );
    }

    return {
        preferredDays,
        sessionDurationMin,
        sessionDurationMax,
        intensity: validateIntensity(input.intensity),
        equipmentLevel: validateEquipmentLevel(
            input.equipmentLevel,
        ),
        isActive,
    };
}

export function validateStrengthPreferenceUpdateInput(
    input: UpdateStrengthPreferenceInput,
): UpdateStrengthPreferenceInput {
    if (!input || typeof input !== 'object') {
        throw new RangeError('Invalid strength preference input.');
    }

    const normalized: UpdateStrengthPreferenceInput = {};

    if (input.preferredDays !== undefined) {
        normalized.preferredDays = validatePreferredDays(
            input.preferredDays,
        );
    }

    if (input.sessionDurationMin !== undefined) {
        normalized.sessionDurationMin = validateDuration(
            input.sessionDurationMin,
            'Minimum session duration',
        );
    }

    if (input.sessionDurationMax !== undefined) {
        normalized.sessionDurationMax = validateDuration(
            input.sessionDurationMax,
            'Maximum session duration',
        );
    }

    if (input.intensity !== undefined) {
        normalized.intensity = validateIntensity(input.intensity);
    }

    if (input.equipmentLevel !== undefined) {
        normalized.equipmentLevel = validateEquipmentLevel(
            input.equipmentLevel,
        );
    }

    if (input.isActive !== undefined) {
        if (typeof input.isActive !== 'boolean') {
            throw new RangeError('isActive must be a boolean.');
        }

        normalized.isActive = input.isActive;
    }

    if (Object.keys(normalized).length === 0) {
        throw new RangeError(
            'At least one preference field must be provided.',
        );
    }

    return normalized;
}