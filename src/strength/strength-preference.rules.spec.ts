import {
    validateStrengthPreferenceInput,
    validateStrengthPreferenceUpdateInput,
} from './strength-preference.rules';

import type {
    CreateStrengthPreferenceInput,
} from './strength-preference.types';

const validInput: CreateStrengthPreferenceInput = {
    preferredDays: ['WEDNESDAY', 'SUNDAY'],
    sessionDurationMin: 20,
    sessionDurationMax: 35,
    intensity: 'MODERATE',
    equipmentLevel: 'NONE',
};

describe('Strength Preference Rules', () => {
    it('should accept a valid preference', () => {
        expect(
            validateStrengthPreferenceInput(validInput),
        ).toEqual({
            ...validInput,
            isActive: true,
        });
    });

    it('should default isActive to true', () => {
        expect(
            validateStrengthPreferenceInput(validInput).isActive,
        ).toBe(true);
    });

    it('should accept an inactive preference without preferred days', () => {
        expect(
            validateStrengthPreferenceInput({
                ...validInput,
                preferredDays: [],
                isActive: false,
            }).preferredDays,
        ).toEqual([]);
    });

    it('should reject an active preference without preferred days', () => {
        expect(() =>
            validateStrengthPreferenceInput({
                ...validInput,
                preferredDays: [],
            }),
        ).toThrow('requires at least one preferred day');
    });

    it('should reject duplicate preferred days', () => {
        expect(() =>
            validateStrengthPreferenceInput({
                ...validInput,
                preferredDays: ['WEDNESDAY', 'WEDNESDAY'],
            }),
        ).toThrow('cannot contain duplicates');
    });

    it('should reject unsupported preferred days', () => {
        expect(() =>
            validateStrengthPreferenceInput({
                ...validInput,
                preferredDays: ['INVALID'] as any,
            }),
        ).toThrow('Invalid preferred day');
    });

    it('should reject non-positive minimum duration', () => {
        expect(() =>
            validateStrengthPreferenceInput({
                ...validInput,
                sessionDurationMin: 0,
            }),
        ).toThrow('positive integer');
    });

    it('should reject duration above 120 minutes', () => {
        expect(() =>
            validateStrengthPreferenceInput({
                ...validInput,
                sessionDurationMax: 121,
            }),
        ).toThrow('cannot exceed 120 minutes');
    });

    it('should reject minimum duration greater than maximum', () => {
        expect(() =>
            validateStrengthPreferenceInput({
                ...validInput,
                sessionDurationMin: 40,
                sessionDurationMax: 30,
            }),
        ).toThrow('cannot exceed maximum');
    });

    it('should reject decimal duration values', () => {
        expect(() =>
            validateStrengthPreferenceInput({
                ...validInput,
                sessionDurationMin: 20.5,
            }),
        ).toThrow('positive integer');
    });

    it('should reject invalid intensity', () => {
        expect(() =>
            validateStrengthPreferenceInput({
                ...validInput,
                intensity: 'EXTREME',
            } as any),
        ).toThrow('Invalid strength intensity');
    });

    it('should reject invalid equipment level', () => {
        expect(() =>
            validateStrengthPreferenceInput({
                ...validInput,
                equipmentLevel: 'ADVANCED',
            } as any),
        ).toThrow('Invalid equipment level');
    });

    it('should reject non-boolean isActive', () => {
        expect(() =>
            validateStrengthPreferenceInput({
                ...validInput,
                isActive: 'yes',
            } as any),
        ).toThrow('isActive must be a boolean');
    });

    it('should accept a partial update', () => {
        expect(
            validateStrengthPreferenceUpdateInput({
                intensity: 'LOW',
            }),
        ).toEqual({
            intensity: 'LOW',
        });
    });

    it('should reject an empty update', () => {
        expect(() =>
            validateStrengthPreferenceUpdateInput({}),
        ).toThrow('At least one preference field');
    });

    it('should reject duplicate days in an update', () => {
        expect(() =>
            validateStrengthPreferenceUpdateInput({
                preferredDays: ['MONDAY', 'MONDAY'],
            }),
        ).toThrow('cannot contain duplicates');
    });

    it('should reject an invalid update duration', () => {
        expect(() =>
            validateStrengthPreferenceUpdateInput({
                sessionDurationMax: 150,
            }),
        ).toThrow('cannot exceed 120 minutes');
    });
});