
import type {
  CoachingExplanation,
  TrainingAnalysis,
  WorkoutPrescription,
} from './coaching.types';

function formatTarget(
  prescription: WorkoutPrescription,
): string {
  if (prescription.durationMinutes != null) {
    return `${prescription.durationMinutes} menit`;
  }

  if (prescription.distanceKm != null) {
    return `${prescription.distanceKm.toFixed(1)} km`;
  }

  return 'target belum tersedia';
}

function formatIntensity(
  intensity: WorkoutPrescription['intensity'],
): string {
  switch (intensity) {
    case 'low':
      return 'rendah';
    case 'moderate':
      return 'sedang';
    case 'high':
      return 'tinggi';
  }
}


function buildStrengthAdaptationExplanation(
  analysis: TrainingAnalysis,
  prescription: WorkoutPrescription,
): string | null {
  if (
    !prescription.workoutType.includes('strength_training') ||
    prescription.intensity !== 'low'
  ) {
    return null;
  }

  const adaptationCodes = [
    'high_leg_fatigue',
    'high_workout_difficulty',
    'worse_than_expected',
  ] as const;

  const adaptationReasons = analysis.observations
    .filter(
      (observation) =>
        adaptationCodes.includes(
          observation.code as typeof adaptationCodes[number],
        ) &&
        prescription.rationaleObservationCodes.includes(observation.code),
    )
    .map((observation) => observation.summary);

  if (adaptationReasons.length === 0) {
    return null;
  }

  return (
    `Intensitas strength ditetapkan rendah sebagai penyesuaian terhadap feedback latihan: ` +
    `${adaptationReasons.join(' ')}`
  );
}

function buildRationale(
  analysis: TrainingAnalysis,
  prescription: WorkoutPrescription,
): string[] {
  const rationale: string[] = [];

  for (const code of prescription.rationaleObservationCodes) {
    const observation = analysis.observations.find(
      (item) => item.code === code,
    );

    if (observation) {
      rationale.push(observation.summary);
    }
  }

  if (rationale.length === 0) {
    rationale.push(
      'Belum ada observasi latihan yang secara langsung mendukung rekomendasi ini. Sesi mengikuti aturan dasar untuk jenis workout yang dipilih.',
    );
  }

  const adaptationExplanation = buildStrengthAdaptationExplanation(
    analysis,
    prescription,
  );

  if (adaptationExplanation) {
    rationale.push(adaptationExplanation);
  }

  rationale.push(
    `Tujuan sesi: ${prescription.objective}`,
  );

  for (const segment of prescription.segments) {
    rationale.push(
      `${segment.type}: ${segment.description}`,
    );
  }

  return rationale;
}

export function buildCoachingExplanation(
  analysis: TrainingAnalysis,
  prescription: WorkoutPrescription,
): CoachingExplanation {
  const summary =
    `${prescription.title}. ${prescription.objective} ` +
    `Target: ${formatTarget(prescription)}. ` +
    `Intensitas: ${formatIntensity(prescription.intensity)}.`;

  return {
    summary,
    rationale: buildRationale(analysis, prescription),
    limitations: analysis.limitations.map(
      (limitation) => limitation.description,
    ),
  };
}