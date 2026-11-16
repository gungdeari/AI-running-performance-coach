import {
    STRENGTH_DAYS,
    STRENGTH_INTENSITIES,
    EQUIPMENT_LEVELS,
} from './strength-preference.constants';

export type StrengthDayValue =
    (typeof STRENGTH_DAYS)[number];

export type StrengthIntensityValue =
    (typeof STRENGTH_INTENSITIES)[number];

export type EquipmentLevelValue =
    (typeof EQUIPMENT_LEVELS)[number];

export interface CreateStrengthPreferenceInput {
    preferredDays: StrengthDayValue[];
    sessionDurationMin: number;
    sessionDurationMax: number;
    intensity: StrengthIntensityValue;
    equipmentLevel: EquipmentLevelValue;
    isActive?: boolean;
}

export interface UpdateStrengthPreferenceInput {
    preferredDays?: StrengthDayValue[];
    sessionDurationMin?: number;
    sessionDurationMax?: number;
    intensity?: StrengthIntensityValue;
    equipmentLevel?: EquipmentLevelValue;
    isActive?: boolean;
}