import {
    TRAINING_GOAL_DISTANCES,
    TRAINING_GOAL_TIMEZONE,
} from './training-goals.constants';

import type {
    CreateTrainingGoalInput,
} from './training-goals.types';

function getLocalDateKey(date: Date): string {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: TRAINING_GOAL_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);

    const values = Object.fromEntries(
      parts.map((part) => [part.type, part.value]),
    );

    return `${values.year}-${values.month}-${values.day}`;
}

export function validateTrainingGoalInput(
    input: CreateTrainingGoalInput,
    now: Date = new Date(),
): CreateTrainingGoalInput {
    if (!Number.isFinite(now.getTime())) {
      throw new RangeError('Invalid reference date.');
    }

    if (
      !TRAINING_GOAL_DISTANCES.some(
        (distance) => distance === input.targetDistanceM,
      )
    ) {
      throw new RangeError(
        'Unsupported training goal distance.',
      );
    }

    if (
      input.targetTimeSeconds != null &&
      (
        !Number.isSafeInteger(input.targetTimeSeconds) ||
        input.targetTimeSeconds <= 0
      )
    ) {
      throw new RangeError(
        'Target time must be a positive integer.',
      );
    }

    if (
      input.eventName != null &&
      (
        typeof input.eventName !== 'string' ||
        input.eventName.trim().length === 0 ||
        input.eventName.trim().length > 100
      )
    ) {
      throw new RangeError(
        'Event name must contain 1–100 characters.',
      );
    }

    if (input.eventDate != null) {
      const date = new Date(
        `${input.eventDate}T00:00:00.000Z`,
      );

      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(input.eventDate) ||
        Number.isNaN(date.getTime()) ||
        date.toISOString().slice(0, 10) !== input.eventDate
      ) {
        throw new RangeError(
          'Event date must use a valid YYYY-MM-DD date.',
        );
      }

      if (input.eventDate <= getLocalDateKey(now)) {
        throw new RangeError(
          'Event date must be in the future.',
        );
      }
    }

    return {
      targetDistanceM: input.targetDistanceM,
      targetTimeSeconds: input.targetTimeSeconds ?? null,
      eventName: input.eventName?.trim() || null,
      eventDate: input.eventDate ?? null,
    };
}

export function calculateGoalTargetPace(
    targetDistanceM: number,
    targetTimeSeconds: number | null,
): number | null {
    if (targetTimeSeconds == null) {
        return null;
    }

    return targetTimeSeconds / (targetDistanceM / 1000);
}