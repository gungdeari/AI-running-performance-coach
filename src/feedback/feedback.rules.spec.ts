
import { BadRequestException } from '@nestjs/common';
import {
  hasFeedbackContent,
  validateFeedbackInput,
} from './feedback.rules';

describe('Feedback Rules', () => {
    describe('RPE and leg fatigue', () => {
        it('should accept valid scores', () => {
            expect(
                validateFeedbackInput({
                rpe: 8,
                legFatigue: 6,
                }),
            ).toEqual({
                rpe: 8,
                legFatigue: 6,
            });
        });

        it('should reject scores below 1', () => {
            expect(() =>
                validateFeedbackInput({ rpe: 0 }),
            ).toThrow(BadRequestException);
        });

        it('should reject scores above 10', () => {
            expect(() =>
                validateFeedbackInput({ legFatigue: 11 }),
            ).toThrow(BadRequestException);
        });

        it('should reject decimal scores', () => {
            expect(() =>
                validateFeedbackInput({ rpe: 7.5 }),
            ).toThrow(BadRequestException);
        });

        it('should accept null scores', () => {
            expect(
                validateFeedbackInput({ rpe: null }),
            ).toEqual({ rpe: null });
        });
    });

    describe('Enum validation', () => {
        it('should accept valid workout difficulty', () => {
            expect(
                validateFeedbackInput({
                workoutDifficulty: 'HARD',
                }),
            ).toEqual({
                workoutDifficulty: 'HARD',
            });
        });

        it('should reject invalid workout difficulty', () => {
            expect(() =>
                validateFeedbackInput({
                workoutDifficulty: 'EXTREME',
                } as any),
            ).toThrow(BadRequestException);
        });

        it('should accept valid perceived response', () => {
            expect(
                validateFeedbackInput({
                perceivedResponse: 'AS_EXPECTED',
                }),
            ).toEqual({
                perceivedResponse: 'AS_EXPECTED',
            });
        });

        it('should reject invalid perceived response', () => {
            expect(() =>
                validateFeedbackInput({
                perceivedResponse: 'NORMAL',
                } as any),
            ).toThrow(BadRequestException);
        });
    });

    describe('Notes validation', () => {
        it('should trim notes', () => {
            expect(
                validateFeedbackInput({
                notes: '  Legs felt good  ',
                }),
            ).toEqual({
                notes: 'Legs felt good',
            });
        });

        it('should reject notes exceeding 500 characters', () => {
            expect(() =>
                validateFeedbackInput({
                notes: 'a'.repeat(501),
                }),
            ).toThrow(BadRequestException);
        });

        it('should normalize whitespace-only notes to null', () => {
            expect(
                validateFeedbackInput({
                notes: '   ',
                }),
            ).toEqual({
                notes: null,
            });
        });
    });

    describe('Feedback content', () => {
        it('should reject an empty payload', () => {
            expect(() =>
                validateFeedbackInput({}),
            ).toThrow(BadRequestException);
        });

        it('should detect non-empty feedback', () => {
            expect(
                hasFeedbackContent({
                rpe: 7,
                notes: null,
                }),
            ).toBe(true);
        });

        it('should detect feedback with no content', () => {
            expect(
                hasFeedbackContent({
                rpe: null,
                legFatigue: null,
                workoutDifficulty: null,
                perceivedResponse: null,
                notes: null,
                }),
            ).toBe(false);
        });

        it('should reject a payload containing only null values', () => {
            expect(() =>
                validateFeedbackInput({
                rpe: null,
                notes: null,
                }),
            ).not.toThrow();

            expect(
                hasFeedbackContent(
                validateFeedbackInput({
                    rpe: null,
                    notes: null,
                }),
                ),
            ).toBe(false);
        });
    });
});
