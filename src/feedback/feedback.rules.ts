import { BadRequestException } from '@nestjs/common';
import {
  MAX_FEEDBACK_NOTES_LENGTH,
  MAX_FEEDBACK_SCORE,
  MIN_FEEDBACK_SCORE,
  PERCEIVED_RESPONSES,
  WORKOUT_DIFFICULTIES,
} from './feedback.constants';
import {
  FeedbackInput,
  PerceivedResponse,
  WorkoutDifficulty,
} from './feedback.types';

function validateScore(
  value: number | null,
  fieldName: string,
): number | null {
  if (value === null) {
    return null;
  }

  if (
    !Number.isInteger(value) ||
    value < MIN_FEEDBACK_SCORE ||
    value > MAX_FEEDBACK_SCORE
  ) {
    throw new BadRequestException(
      `${fieldName} must be an integer between ${MIN_FEEDBACK_SCORE} and ${MAX_FEEDBACK_SCORE}.`,
    );
  }

  return value;
}

function validateWorkoutDifficulty(
  value: WorkoutDifficulty | null,
): WorkoutDifficulty | null {
  if (value === null) {
    return null;
  }

  if (
    !(WORKOUT_DIFFICULTIES as readonly string[]).includes(value)
  ) {
    throw new BadRequestException('Invalid workout difficulty.');
  }

  return value;
}

function validatePerceivedResponse(
  value: PerceivedResponse | null,
): PerceivedResponse | null {
  if (value === null) {
    return null;
  }

  if (
    !(PERCEIVED_RESPONSES as readonly string[]).includes(value)
  ) {
    throw new BadRequestException('Invalid perceived response.');
  }

  return value;
}

function validateNotes(value: string | null): string | null {
  if (value === null) {
    return null;
  }

  if (typeof value !== 'string') {
    throw new BadRequestException('Notes must be a string.');
  }

  const normalized = value.trim();

  if (normalized.length > MAX_FEEDBACK_NOTES_LENGTH) {
    throw new BadRequestException(
      `Notes must not exceed ${MAX_FEEDBACK_NOTES_LENGTH} characters.`,
    );
  }

  return normalized.length > 0 ? normalized : null;
}

export function validateFeedbackInput(
  input: FeedbackInput,
): FeedbackInput {
  if (
    !input ||
    typeof input !== 'object' ||
    Array.isArray(input)
  ) {
    throw new BadRequestException('Invalid feedback payload.');
  }

  const normalized: FeedbackInput = {};

  if ('rpe' in input) {
    normalized.rpe = validateScore(input.rpe ?? null, 'RPE');
  }

  if ('legFatigue' in input) {
    normalized.legFatigue = validateScore(
      input.legFatigue ?? null,
      'Leg fatigue',
    );
  }

  if ('workoutDifficulty' in input) {
    normalized.workoutDifficulty = validateWorkoutDifficulty(
      input.workoutDifficulty ?? null,
    );
  }

  if ('perceivedResponse' in input) {
    normalized.perceivedResponse = validatePerceivedResponse(
      input.perceivedResponse ?? null,
    );
  }

  if ('notes' in input) {
    normalized.notes = validateNotes(input.notes ?? null);
  }

  if (Object.keys(normalized).length === 0) {
    throw new BadRequestException(
      'At least one feedback field must be provided.',
    );
  }

  return normalized;
}

export function hasFeedbackContent(
  feedback: FeedbackInput,
): boolean {
  return (
    feedback.rpe != null ||
    feedback.legFatigue != null ||
    feedback.workoutDifficulty != null ||
    feedback.perceivedResponse != null ||
    feedback.notes != null
  );
}