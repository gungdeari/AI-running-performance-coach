export interface CreateTrainingGoalInput {
    targetDistanceM: number;
    targetTimeSeconds?: number | null;
    eventName?: string | null;
    eventDate?: string | null;
}
  
export interface UpdateTrainingGoalInput {
    targetDistanceM?: number;
    targetTimeSeconds?: number | null;
    eventName?: string | null;
    eventDate?: string | null;
}
  
export type TrainingGoalTerminalStatus =
    | 'ACHIEVED'
    | 'CANCELLED'
    | 'EXPIRED';