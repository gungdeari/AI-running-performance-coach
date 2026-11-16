import {
    calculateGoalTargetPace,
    validateTrainingGoalInput,
} from './training-goals.rules';

describe('Training Goals Rules', () => {
    const now = new Date('2026-11-11T08:00:00+08:00');

    it('should accept a valid 5K goal', () => {
      expect(
        validateTrainingGoalInput(
          {
            targetDistanceM: 5000,
            targetTimeSeconds: 1800,
            eventName: 'Ubud Run',
            eventDate: '2026-12-20',
          },
          now,
        ),
      ).toEqual({
        targetDistanceM: 5000,
        targetTimeSeconds: 1800,
        eventName: 'Ubud Run',
        eventDate: '2026-12-20',
      });
    });

    it('should reject unsupported distances', () => {
      expect(() =>
        validateTrainingGoalInput(
          { targetDistanceM: 3000 },
          now,
        ),
      ).toThrow(RangeError);
    });

    it('should reject invalid target time', () => {
      expect(() =>
        validateTrainingGoalInput(
          {
            targetDistanceM: 5000,
            targetTimeSeconds: 0,
          },
          now,
        ),
      ).toThrow(RangeError);
    });

    it('should reject past event dates', () => {
      expect(() =>
        validateTrainingGoalInput(
          {
            targetDistanceM: 5000,
            eventDate: '2026-11-10',
          },
          now,
        ),
      ).toThrow(RangeError);
    });

    it('should reject invalid calendar dates', () => {
      expect(() =>
        validateTrainingGoalInput(
          {
            targetDistanceM: 5000,
            eventDate: '2026-02-30',
          },
          now,
        ),
      ).toThrow(RangeError);
    });

    it('should calculate target pace correctly', () => {
      expect(
        calculateGoalTargetPace(5000, 1800),
      ).toBe(360);
    });

    it('should return null when target time is absent', () => {
      expect(
        calculateGoalTargetPace(5000, null),
      ).toBeNull();
    });
});