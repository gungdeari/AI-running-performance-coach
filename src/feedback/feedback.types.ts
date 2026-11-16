import {
    PERCEIVED_RESPONSES,
    WORKOUT_DIFFICULTIES,
} from './feedback.constants';
  
export type WorkoutDifficulty =
    (typeof WORKOUT_DIFFICULTIES)[number];
  
export type PerceivedResponse =
    (typeof PERCEIVED_RESPONSES)[number];
  
export interface FeedbackInput {
    rpe?: number | null;
    legFatigue?: number | null;
    workoutDifficulty?: WorkoutDifficulty | null;
    perceivedResponse?: PerceivedResponse | null;
    notes?: string | null;
}
  
export type CreateActivityFeedbackInput = FeedbackInput;
export type UpdateActivityFeedbackInput = FeedbackInput;