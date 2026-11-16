import {
    getCompatibleEquipmentLevels,
    validateListStrengthExercisesInput,
} from './strength-exercise.rules';

describe('Strength Exercise Rules', () => {
    describe('getCompatibleEquipmentLevels', () => {
        it('should allow only NONE equipment for NONE users', () => {
            expect(
                getCompatibleEquipmentLevels('NONE'),
            ).toEqual(['NONE']);
        });

        it('should allow NONE and MINIMAL for MINIMAL users', () => {
            expect(
                getCompatibleEquipmentLevels('MINIMAL'),
            ).toEqual(['NONE', 'MINIMAL']);
        });

        it('should allow all equipment levels for FULL users', () => {
            expect(
                getCompatibleEquipmentLevels('FULL'),
            ).toEqual(['NONE', 'MINIMAL', 'FULL']);
        });
    });

    describe('validateListStrengthExercisesInput', () => {
        it('should accept a valid equipment filter', () => {
            expect(
                validateListStrengthExercisesInput({
                    equipmentLevel: 'NONE',
                }),
            ).toEqual({
                equipmentLevel: 'NONE',
                difficulty: undefined,
                exerciseType: undefined,
                targetAreas: undefined,
            });
        });

        it('should accept valid exercise filters', () => {
            expect(
                validateListStrengthExercisesInput({
                    equipmentLevel: 'MINIMAL',
                    difficulty: 'MODERATE',
                    exerciseType: 'STRENGTH',
                    targetAreas: ['GLUTES', 'CORE'],
                }),
            ).toEqual({
                equipmentLevel: 'MINIMAL',
                difficulty: 'MODERATE',
                exerciseType: 'STRENGTH',
                targetAreas: ['GLUTES', 'CORE'],
            });
        });

        it('should reject invalid equipment level', () => {
            expect(() =>
                validateListStrengthExercisesInput({
                    equipmentLevel: 'ADVANCED',
                } as any),
            ).toThrow('Invalid equipment level');
        });

        it('should reject invalid difficulty', () => {
            expect(() =>
                validateListStrengthExercisesInput({
                    equipmentLevel: 'NONE',
                    difficulty: 'EXTREME',
                } as any),
            ).toThrow('Invalid exercise difficulty');
        });

        it('should reject invalid exercise type', () => {
            expect(() =>
                validateListStrengthExercisesInput({
                    equipmentLevel: 'NONE',
                    exerciseType: 'CARDIO',
                } as any),
            ).toThrow('Invalid exercise type');
        });

        it('should reject invalid target area', () => {
            expect(() =>
                validateListStrengthExercisesInput({
                    equipmentLevel: 'NONE',
                    targetAreas: ['CHEST'],
                } as any),
            ).toThrow('Invalid exercise target area');
        });

        it('should reject duplicate target areas', () => {
            expect(() =>
                validateListStrengthExercisesInput({
                    equipmentLevel: 'NONE',
                    targetAreas: ['GLUTES', 'GLUTES'],
                }),
            ).toThrow('cannot contain duplicates');
        });

        it('should reject non-array target areas', () => {
            expect(() =>
                validateListStrengthExercisesInput({
                    equipmentLevel: 'NONE',
                    targetAreas: 'GLUTES',
                } as any),
            ).toThrow('Target areas must be an array');
        });
    });
});