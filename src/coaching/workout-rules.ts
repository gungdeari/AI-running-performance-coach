import {
  COACHING_MINIMUM_RECENT_ACTIVITIES,
} from './coaching.constants';

import type {
  CoachingContext,
  CoachingWorkoutType,
  CoachingObservationCode,
  WorkoutPrescription,
  CoachingActivityFeedback,
} from './coaching.types';

const HIGH_RPE_THRESHOLD = 8;
const HIGH_LEG_FATIGUE_THRESHOLD = 4;

function getFeedback(
  context: CoachingContext,
): CoachingActivityFeedback[] {
  return context.strength?.feedback ?? [];
}

function hasHighLegFatigue(
  feedback: CoachingActivityFeedback[],
): boolean {
  return feedback.some(
    (item) =>
      typeof item.legFatigue === 'number' &&
      Number.isFinite(item.legFatigue) &&
      item.legFatigue >= HIGH_LEG_FATIGUE_THRESHOLD &&
      item.legFatigue <= 5,
  );
}

function hasHighWorkoutDifficulty(
  feedback: CoachingActivityFeedback[],
): boolean {
  return feedback.some(
    (item) =>
      item.workoutDifficulty === 'HARD' ||
      item.workoutDifficulty === 'VERY_HARD',
  );
}

function hasWorseThanExpectedResponse(
  feedback: CoachingActivityFeedback[],
): boolean {
  return feedback.some(
    (item) =>
      item.perceivedResponse === 'WORSE_THAN_EXPECTED',
  );
}

function hasHighRpe(
  feedback: CoachingActivityFeedback[],
): boolean {
  return feedback.some(
    (item) =>
      typeof item.rpe === 'number' &&
      Number.isFinite(item.rpe) &&
      item.rpe >= HIGH_RPE_THRESHOLD &&
      item.rpe <= 10,
  );
}

function createEasyWorkout(): WorkoutPrescription {
  return {
    workoutType: 'easy',
    title: 'Easy Run',
    objective:
      'Maintain running consistency with a comfortable effort.',
    intensity: 'low',
    durationMinutes: 30,
    distanceKm: null,
    segments: [
      {
        type: 'warmup',
        description:
          'Start with gentle walking and easy movement.',
        durationMinutes: 5,
        distanceKm: null,
      },
      {
        type: 'main',
        description:
          'Run at a comfortable, conversational effort.',
        durationMinutes: 20,
        distanceKm: null,
      },
      {
        type: 'cooldown',
        description:
          'Finish with easy walking.',
        durationMinutes: 5,
        distanceKm: null,
      },
    ],
    rationaleObservationCodes: ['consistency'],
  };
}

function canRecommendLongRun(
  context: CoachingContext,
): boolean {
  const hasEnoughActivities =
    context.activities.length >=
    COACHING_MINIMUM_RECENT_ACTIVITIES;

  const hasEstablishedBaseline =
    context.currentPeriod?.longestRunDistanceKm != null &&
    context.currentPeriod.longestRunDistanceKm > 0;

  return (
    context.dataStatus === 'sufficient' &&
    hasEnoughActivities &&
    hasEstablishedBaseline
  );
}

function createLongRunWorkout(
  context: CoachingContext,
): WorkoutPrescription {
  const baselineDistance =
    context.currentPeriod?.longestRunDistanceKm;

  if (
    baselineDistance == null ||
    !Number.isFinite(baselineDistance) ||
    baselineDistance <= 0
  ) {
    throw new RangeError(
      'A valid long-run baseline is required.',
    );
  }

  return {
    workoutType: 'long_run',
    title: 'Long Run',
    objective:
      'Maintain the established long-run distance baseline.',
    intensity: 'low',
    durationMinutes: null,
    distanceKm: baselineDistance,
    segments: [
      {
        type: 'warmup',
        description:
          'Start with gentle walking and easy movement.',
        durationMinutes: 5,
        distanceKm: null,
      },
      {
        type: 'main',
        description:
          'Run comfortably and maintain the established distance baseline.',
        durationMinutes: null,
        distanceKm: baselineDistance,
      },
      {
        type: 'cooldown',
        description:
          'Finish with easy walking.',
        durationMinutes: 5,
        distanceKm: null,
      },
    ],
    rationaleObservationCodes: ['long_run'],
  };
}

function createStrengthWorkout(
  context: CoachingContext,
): WorkoutPrescription {
  const feedback = getFeedback(context);

  const highLegFatigue = hasHighLegFatigue(feedback);
  const highDifficulty = hasHighWorkoutDifficulty(feedback);
  const worseThanExpected =
    hasWorseThanExpectedResponse(feedback);

  const requiresConservativeWorkout =
    highLegFatigue ||
    highDifficulty ||
    worseThanExpected;

  const rationaleObservationCodes: CoachingObservationCode[] = [];

  if (highLegFatigue) {
    rationaleObservationCodes.push('high_leg_fatigue');
  }

  if (highDifficulty) {
    rationaleObservationCodes.push(
      'high_workout_difficulty',
    );
  }

  if (worseThanExpected) {
    rationaleObservationCodes.push(
      'worse_than_expected',
    );
  }

  return {
    workoutType: 'strength_training',
    title: requiresConservativeWorkout
      ? 'Light Bodyweight Strength Training'
      : 'Bodyweight Strength Training',
    objective: requiresConservativeWorkout
      ? 'Maintain strength with a reduced training load and comfortable effort.'
      : 'Support general running strength with a moderate bodyweight session.',
    intensity: requiresConservativeWorkout
      ? 'low'
      : 'moderate',
    durationMinutes: requiresConservativeWorkout
      ? 20
      : 25,
    distanceKm: null,
    segments: [
      {
        type: 'warmup',
        description:
          'Perform gentle mobility and dynamic movements.',
        durationMinutes: 5,
        distanceKm: null,
      },
      {
        type: 'main',
        description: requiresConservativeWorkout
          ? 'Perform gentle bodyweight movements with controlled, comfortable effort. Avoid pushing through fatigue.'
          : 'Perform controlled bodyweight exercises with comfortable effort.',
        durationMinutes: requiresConservativeWorkout
          ? 10
          : 15,
        distanceKm: null,
      },
      {
        type: 'cooldown',
        description:
          'Finish with gentle mobility.',
        durationMinutes: 5,
        distanceKm: null,
      },
    ],
    rationaleObservationCodes,
  };
}

export function generateWorkoutPrescription(
  context: CoachingContext,
  requestedWorkoutType?: CoachingWorkoutType,
): WorkoutPrescription {
  const workoutType = requestedWorkoutType ?? 'easy';
  const feedback = getFeedback(context);

  switch (workoutType) {
    case 'easy':
      return createEasyWorkout();

    case 'long_run':
      if (!canRecommendLongRun(context)) {
        throw new RangeError(
          'Insufficient training history for a long-run prescription.',
        );
      }

      return createLongRunWorkout(context);

    case 'strength_training':
      return createStrengthWorkout(context);

    case 'tempo':
    case 'interval':
      if (hasHighRpe(feedback)) {
        throw new RangeError(
          `Automatic ${workoutType} prescription is blocked due to high recent RPE.`,
        );
      }

      throw new RangeError(
        `Automatic prescription for ${workoutType} is not supported yet.`,
      );

    default:
      throw new RangeError(
        `Unsupported workout type: ${String(workoutType)}`,
      );
  }
}
