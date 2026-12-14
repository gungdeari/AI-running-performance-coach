import type {
  CoachingActivityFeedback,
  CoachingContext,
  TrainingAnalysis,
  TrainingEvidence,
  TrainingObservation,
} from './coaching.types';

import type {
  PeriodComparisonMetric,
  PersonalRecordResult,
} from '../metrics/metrics.types';

const HIGH_RPE_THRESHOLD = 8;
const HIGH_LEG_FATIGUE_THRESHOLD = 4;

function isFiniteNumber(value: number | null): value is number {
  return value !== null && Number.isFinite(value);
}

function formatDistance(value: number): string {
  return `${value.toFixed(1)} km`;
}

function formatPace(value: number): string {
  const totalSeconds = Math.round(value);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${minutes}:${String(seconds).padStart(2, '0')} min/km`;
}

function formatDuration(value: number): string {
  const totalSeconds = Math.round(value);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

function getDirection(
  currentValue: number,
  previousValue: number,
): 'increased' | 'decreased' | 'stable' {
  if (currentValue > previousValue) return 'increased';
  if (currentValue < previousValue) return 'decreased';
  return 'stable';
}

function createComparisonEvidence(
  metric: string,
  comparison: PeriodComparisonMetric,
  unit: string,
): TrainingEvidence | null {
  if (
    !isFiniteNumber(comparison.currentValue) ||
    !isFiniteNumber(comparison.previousValue)
  ) {
    return null;
  }

  return {
    metric,
    currentValue: comparison.currentValue,
    previousValue: comparison.previousValue,
    unit,
  };
}

function analyzeVolumeTrend(
  context: CoachingContext,
): TrainingObservation | null {
  const comparison = context.periodComparison?.distanceKm;

  if (!comparison) return null;

  const evidence = createComparisonEvidence(
    'weekly_distance',
    comparison,
    'km',
  );

  if (!evidence) return null;

  const direction = getDirection(
    evidence.currentValue as number,
    evidence.previousValue as number,
  );

  const summary =
    direction === 'increased'
      ? `Total jarak mingguan meningkat dari ${formatDistance(evidence.previousValue as number)} menjadi ${formatDistance(evidence.currentValue as number)}.`
      : direction === 'decreased'
        ? `Total jarak mingguan menurun dari ${formatDistance(evidence.previousValue as number)} menjadi ${formatDistance(evidence.currentValue as number)}.`
        : `Total jarak mingguan stabil di ${formatDistance(evidence.currentValue as number)}.`;

  return {
    code: 'volume_trend',
    severity: 'info',
    summary,
    evidence: [evidence],
  };
}

function analyzeConsistency(
  context: CoachingContext,
): TrainingObservation | null {
  const comparison = context.periodComparison?.activityCount;

  if (!comparison) return null;

  const evidence = createComparisonEvidence(
    'weekly_activity_count',
    comparison,
    'activities',
  );

  if (!evidence) return null;

  const direction = getDirection(
    evidence.currentValue as number,
    evidence.previousValue as number,
  );

  const summary =
    direction === 'increased'
      ? `Frekuensi aktivitas mingguan meningkat dari ${evidence.previousValue} menjadi ${evidence.currentValue} aktivitas.`
      : direction === 'decreased'
        ? `Frekuensi aktivitas mingguan menurun dari ${evidence.previousValue} menjadi ${evidence.currentValue} aktivitas.`
        : `Frekuensi aktivitas mingguan stabil di ${evidence.currentValue} aktivitas.`;

  return {
    code: 'consistency',
    severity: 'info',
    summary,
    evidence: [evidence],
  };
}

function analyzePaceTrend(
  context: CoachingContext,
): TrainingObservation | null {
  const comparison = context.periodComparison?.averagePaceSecondsPerKm;

  if (!comparison) return null;

  const evidence = createComparisonEvidence(
    'average_elapsed_pace',
    comparison,
    'seconds/km',
  );

  if (!evidence) return null;

  // A lower pace value means a faster running pace.
  const direction = getDirection(
    evidence.currentValue as number,
    evidence.previousValue as number,
  );

  const summary =
    direction === 'decreased'
      ? `Rata-rata elapsed pace lebih cepat, dari ${formatPace(evidence.previousValue as number)} menjadi ${formatPace(evidence.currentValue as number)}.`
      : direction === 'increased'
        ? `Rata-rata elapsed pace lebih lambat, dari ${formatPace(evidence.previousValue as number)} menjadi ${formatPace(evidence.currentValue as number)}.`
        : `Rata-rata elapsed pace stabil di ${formatPace(evidence.currentValue as number)}.`;

  return {
    code: 'pace_trend',
    severity: 'info',
    summary,
    evidence: [evidence],
  };
}

function analyzeLongRun(context: CoachingContext): TrainingObservation | null {
  const comparison = context.periodComparison?.longestRunDistanceKm;

  if (!comparison) return null;

  const evidence = createComparisonEvidence(
    'longest_run_distance',
    comparison,
    'km',
  );

  if (!evidence) return null;

  const direction = getDirection(
    evidence.currentValue as number,
    evidence.previousValue as number,
  );

  const summary =
    direction === 'increased'
      ? `Jarak lari terpanjang meningkat dari ${formatDistance(evidence.previousValue as number)} menjadi ${formatDistance(evidence.currentValue as number)}.`
      : direction === 'decreased'
        ? `Jarak lari terpanjang menurun dari ${formatDistance(evidence.previousValue as number)} menjadi ${formatDistance(evidence.currentValue as number)}.`
        : `Jarak lari terpanjang stabil di ${formatDistance(evidence.currentValue as number)}.`;

  return {
    code: 'long_run',
    severity: 'info',
    summary,
    evidence: [evidence],
  };
}

function analyzePersonalRecords(
  records: PersonalRecordResult[],
  startDate: string,
  endDate: string,
): TrainingObservation[] {
  const start = Date.parse(startDate);
  const end = Date.parse(endDate);

  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) {
    throw new RangeError('Invalid coaching analysis window');
  }

  return records.flatMap((item) => {
    const record = item.record;

    if (!record?.startedAt) return [];

    const recordDate = Date.parse(record.startedAt);

    if (
      !Number.isFinite(recordDate) ||
      recordDate < start ||
      recordDate > end
    ) {
      return [];
    }

    return [
      {
        code: 'personal_record' as const,
        severity: 'info' as const,
        summary: `Personal best ${item.label} tercatat dalam periode analisis: ${formatDuration(record.durationSeconds)}.`,
        evidence: [
          {
            metric: `personal_record_${item.key}`,
            currentValue: record.durationSeconds,
            unit: 'seconds',
          },
        ],
      },
    ];
  });
}

function getValidRpeFeedback(
  feedback: CoachingActivityFeedback[],
): CoachingActivityFeedback[] {
  return feedback.filter(
    (item) =>
      item.rpe !== null &&
      Number.isFinite(item.rpe) &&
      item.rpe >= 1 &&
      item.rpe <= 10,
  );
}

function getValidLegFatigueFeedback(
  feedback: CoachingActivityFeedback[],
): CoachingActivityFeedback[] {
  return feedback.filter(
    (item) =>
      item.legFatigue !== null &&
      Number.isFinite(item.legFatigue) &&
      item.legFatigue >= 1 &&
      item.legFatigue <= 5,
  );
}

function createFeedbackCountEvidence(
  metric: string,
  count: number,
): TrainingEvidence {
  return {
    metric,
    currentValue: count,
    unit: 'activities',
  };
}

function analyzeHighRpe(
  feedback: CoachingActivityFeedback[],
): TrainingObservation | null {
  const highRpeFeedback = getValidRpeFeedback(feedback).filter(
    (item) => item.rpe !== null && item.rpe >= HIGH_RPE_THRESHOLD,
  );

  if (highRpeFeedback.length === 0) return null;

  const maximumRpe = Math.max(
    ...highRpeFeedback.map((item) => item.rpe as number),
  );

  return {
    code: 'high_rpe',
    severity: 'warning',
    summary:
      `${highRpeFeedback.length} aktivitas memiliki RPE tinggi (8–10). ` +
      `RPE tertinggi yang dilaporkan adalah ${maximumRpe}/10.`,
    evidence: [
      createFeedbackCountEvidence(
        'high_rpe_activity_count',
        highRpeFeedback.length,
      ),
      {
        metric: 'maximum_reported_rpe',
        currentValue: maximumRpe,
        unit: 'RPE',
      },
    ],
  };
}

function analyzeHighLegFatigue(
  feedback: CoachingActivityFeedback[],
): TrainingObservation | null {
  const highFatigueFeedback = getValidLegFatigueFeedback(feedback).filter(
    (item) =>
      item.legFatigue !== null && item.legFatigue >= HIGH_LEG_FATIGUE_THRESHOLD,
  );

  if (highFatigueFeedback.length === 0) return null;

  const maximumFatigue = Math.max(
    ...highFatigueFeedback.map((item) => item.legFatigue as number),
  );

  return {
    code: 'high_leg_fatigue',
    severity: 'warning',
    summary:
      `${highFatigueFeedback.length} aktivitas menunjukkan leg fatigue tinggi (4–5). ` +
      `Tingkat fatigue tertinggi yang dilaporkan adalah ${maximumFatigue}/5.`,
    evidence: [
      createFeedbackCountEvidence(
        'high_leg_fatigue_activity_count',
        highFatigueFeedback.length,
      ),
      {
        metric: 'maximum_reported_leg_fatigue',
        currentValue: maximumFatigue,
        unit: 'fatigue_score',
      },
    ],
  };
}

function analyzeHighWorkoutDifficulty(
  feedback: CoachingActivityFeedback[],
): TrainingObservation | null {
  const difficultFeedback = feedback.filter(
    (item) =>
      item.workoutDifficulty === 'HARD' ||
      item.workoutDifficulty === 'VERY_HARD',
  );

  if (difficultFeedback.length === 0) return null;

  const veryHardCount = difficultFeedback.filter(
    (item) => item.workoutDifficulty === 'VERY_HARD',
  ).length;

  const summary =
    veryHardCount > 0
      ? `${difficultFeedback.length} aktivitas dilaporkan memiliki tingkat kesulitan HARD atau VERY_HARD, termasuk ${veryHardCount} aktivitas VERY_HARD.`
      : `${difficultFeedback.length} aktivitas dilaporkan memiliki tingkat kesulitan HARD.`;

  return {
    code: 'high_workout_difficulty',
    severity: 'warning',
    summary,
    evidence: [
      createFeedbackCountEvidence(
        'high_workout_difficulty_activity_count',
        difficultFeedback.length,
      ),
      createFeedbackCountEvidence(
        'very_hard_workout_activity_count',
        veryHardCount,
      ),
    ],
  };
}

function analyzeWorseThanExpected(
  feedback: CoachingActivityFeedback[],
): TrainingObservation | null {
  const worseFeedback = feedback.filter(
    (item) => item.perceivedResponse === 'WORSE_THAN_EXPECTED',
  );

  if (worseFeedback.length === 0) return null;

  return {
    code: 'worse_than_expected',
    severity: 'warning',
    summary: `${worseFeedback.length} aktivitas dirasakan lebih berat atau memberikan respons yang lebih buruk dari perkiraan.`,
    evidence: [
      createFeedbackCountEvidence(
        'worse_than_expected_activity_count',
        worseFeedback.length,
      ),
    ],
  };
}

function analyzeActivityFeedback(
  context: CoachingContext,
): TrainingObservation[] {
  const feedback = context.strength?.feedback ?? [];

  if (feedback.length === 0) return [];

  const observations: TrainingObservation[] = [];

  const highRpe = analyzeHighRpe(feedback);
  const highLegFatigue = analyzeHighLegFatigue(feedback);
  const highDifficulty = analyzeHighWorkoutDifficulty(feedback);
  const worseThanExpected = analyzeWorseThanExpected(feedback);

  if (highRpe) observations.push(highRpe);
  if (highLegFatigue) observations.push(highLegFatigue);
  if (highDifficulty) observations.push(highDifficulty);
  if (worseThanExpected) observations.push(worseThanExpected);

  return observations;
}

export function analyzeTraining(context: CoachingContext): TrainingAnalysis {
  const observations: TrainingObservation[] = [];

  const volume = analyzeVolumeTrend(context);
  const consistency = analyzeConsistency(context);
  const pace = analyzePaceTrend(context);
  const longRun = analyzeLongRun(context);

  if (volume) observations.push(volume);
  if (consistency) observations.push(consistency);
  if (pace) observations.push(pace);
  if (longRun) observations.push(longRun);

  observations.push(
    ...analyzePersonalRecords(
      context.personalRecords,
      context.analysisWindow.startDate,
      context.analysisWindow.endDate,
    ),
  );

  observations.push(...analyzeActivityFeedback(context));

  return {
    dataStatus: context.dataStatus,
    observations,
    limitations: context.limitations.map((limitation) => ({
      ...limitation,
    })),
  };
}
