
import { CoachingContextService } from './coaching-context.service';
import { PrismaService } from '../prisma/prisma.service';
import { TrainingGoalsService } from '../goals/training-goals.service';

describe('CoachingContextService', () => {
  let service: CoachingContextService;

  let prisma: {
    activity: {
      findMany: jest.Mock;
    };
    strengthPreference: {
      findUnique: jest.Mock;
    };
    activityFeedback: {
      findMany: jest.Mock;
    };
    strengthExercise: {
      findMany: jest.Mock;
    };
  };

  let trainingGoalsService: {
    getActiveGoal: jest.Mock;
  };

  const now = new Date('2026-11-07T10:00:00+08:00');

  const activityRecords = [
    {
      id: 'activity-1',
      sportType: 'running',
      startedAt: new Date('2026-10-20T08:00:00+08:00'),
      distanceM: 5000,
      durationSeconds: 2100,
      movingDurationSeconds: 2000,
      averageHr: 150,
      maxHr: 170,
      averageCadence: 160,
      elevationGainM: 20,
    },
    {
      id: 'activity-2',
      sportType: 'running',
      startedAt: new Date('2026-10-27T08:00:00+08:00'),
      distanceM: 6000,
      durationSeconds: 2500,
      movingDurationSeconds: 2400,
      averageHr: 155,
      maxHr: 175,
      averageCadence: 162,
      elevationGainM: 25,
    },
    {
      id: 'activity-3',
      sportType: 'running',
      startedAt: new Date('2026-11-03T08:00:00+08:00'),
      distanceM: 5000,
      durationSeconds: 2200,
      movingDurationSeconds: 2100,
      averageHr: 152,
      maxHr: 172,
      averageCadence: 161,
      elevationGainM: 18,
    },
  ];

  beforeEach(() => {
    prisma = {
      activity: {
        findMany: jest.fn().mockResolvedValue(activityRecords),
      },

      strengthPreference: {
        findUnique: jest.fn().mockResolvedValue(null),
      },

      activityFeedback: {
        findMany: jest.fn().mockResolvedValue([]),
      },

      strengthExercise: {
        findMany: jest.fn().mockResolvedValue([]),
      },
    };

    trainingGoalsService = {
      getActiveGoal: jest.fn().mockResolvedValue(null),
    };

    service = new CoachingContextService(
      prisma as unknown as PrismaService,
      trainingGoalsService as unknown as TrainingGoalsService,
    );
  });

  describe('Activity context', () => {
    it('should scope activity query to the requested user', async () => {
      await service.buildContext('user-1', now);

      expect(prisma.activity.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            userId: 'user-1',
          },
        }),
      );
    });

    it('should build completed weekly periods and current activity context', async () => {
      const context = await service.buildContext('user-1', now);

      expect(context.currentPeriod?.periodKey).toBe('2026-10-26');
      expect(context.previousPeriod?.periodKey).toBe('2026-10-19');

      expect(context.periodComparison).not.toBeNull();

      expect(context.activities).toHaveLength(3);
      expect(context.dataStatus).toBe('sufficient');
    });

    it('should calculate personal records from eligible activities', async () => {
      const context = await service.buildContext('user-1', now);

      const fiveKRecord = context.personalRecords.find(
        (record) => record.key === '5k',
      );

      expect(fiveKRecord?.record?.activityId).toBe('activity-1');
    });

    it('should report insufficient history when recent activities are below minimum', async () => {
      prisma.activity.findMany.mockResolvedValue([]);

      const context = await service.buildContext('user-1', now);

      expect(context.dataStatus).toBe('insufficient');

      expect(context.limitations).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            code: 'insufficient_activity_history',
          }),
        ]),
      );
    });

    it('should reject an empty user ID', async () => {
      await expect(
        service.buildContext(' ', now),
      ).rejects.toThrow('User ID is required');

      expect(prisma.activity.findMany).not.toHaveBeenCalled();
      expect(trainingGoalsService.getActiveGoal).not.toHaveBeenCalled();
    });

    it('should reject an invalid reference date', async () => {
      await expect(
        service.buildContext('user-1', new Date('invalid')),
      ).rejects.toThrow('Invalid reference date');
    });
  });

  describe('Training goal context', () => {
    it('should include the active training goal in coaching context', async () => {
      trainingGoalsService.getActiveGoal.mockResolvedValue({
        id: 'goal-1',
        targetDistanceM: 5000,
        targetTimeSeconds: 1800,
        eventName: 'Ubud Run Festival',
        eventDate: new Date('2026-11-22T00:00:00.000Z'),
        status: 'ACTIVE',
      });

      const context = await service.buildContext('user-1', now);

      expect(trainingGoalsService.getActiveGoal).toHaveBeenCalledWith(
        'user-1',
      );

      expect(context.trainingGoal).toEqual({
        id: 'goal-1',
        targetDistanceM: 5000,
        targetTimeSeconds: 1800,
        targetPaceSecondsPerKm: 360,
        eventName: 'Ubud Run Festival',
        eventDate: new Date('2026-11-22T00:00:00.000Z'),
      });
    });

    it('should return null when the user has no active training goal', async () => {
      trainingGoalsService.getActiveGoal.mockResolvedValue(null);

      const context = await service.buildContext('user-1', now);

      expect(context.trainingGoal).toBeNull();
    });

    it('should return null target pace when the active goal has no target time', async () => {
      trainingGoalsService.getActiveGoal.mockResolvedValue({
        id: 'goal-2',
        targetDistanceM: 10000,
        targetTimeSeconds: null,
        eventName: '10K Event',
        eventDate: new Date('2026-12-20T00:00:00.000Z'),
        status: 'ACTIVE',
      });

      const context = await service.buildContext('user-1', now);

      expect(context.trainingGoal).toMatchObject({
        id: 'goal-2',
        targetDistanceM: 10000,
        targetTimeSeconds: null,
        targetPaceSecondsPerKm: null,
      });
    });
  });

  describe('Strength personalization context', () => {
    it('should load active strength preference and compatible exercises', async () => {
      prisma.strengthPreference.findUnique.mockResolvedValue({
        preferredDays: ['WEDNESDAY', 'SUNDAY'],
        sessionDurationMin: 20,
        sessionDurationMax: 35,
        intensity: 'MODERATE',
        equipmentLevel: 'NONE',
        isActive: true,
      });

      const exercises = [
        {
          id: 'exercise-1',
          slug: 'bodyweight-squat',
          name: 'Bodyweight Squat',
          description: 'A basic bodyweight squat.',
          targetAreas: ['QUADRICEPS', 'GLUTES'],
          difficulty: 'EASY',
          equipmentRequirement: 'NONE',
          exerciseType: 'STRENGTH',
          defaultSets: 3,
          defaultReps: 12,
          defaultDurationSeconds: null,
        },
      ];

      prisma.strengthExercise.findMany.mockResolvedValue(exercises);

      const context = await service.buildContext('user-1', now);

      expect(prisma.strengthPreference.findUnique).toHaveBeenCalledWith({
        where: {
          userId: 'user-1',
        },
        select: {
          preferredDays: true,
          sessionDurationMin: true,
          sessionDurationMax: true,
          intensity: true,
          equipmentLevel: true,
          isActive: true,
        },
      });

      expect(prisma.strengthExercise.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            isActive: true,
            equipmentRequirement: {
              in: ['NONE'],
            },
          },
          orderBy: {
            name: 'asc',
          },
        }),
      );

      expect(context.strength.preference).toEqual(
        expect.objectContaining({
          preferredDays: ['WEDNESDAY', 'SUNDAY'],
          isActive: true,
        }),
      );

      expect(context.strength.availableExercises).toEqual(exercises);
    });

    it('should not load exercises when strength preference is inactive', async () => {
      prisma.strengthPreference.findUnique.mockResolvedValue({
        preferredDays: ['WEDNESDAY'],
        sessionDurationMin: 20,
        sessionDurationMax: 35,
        intensity: 'MODERATE',
        equipmentLevel: 'NONE',
        isActive: false,
      });

      const context = await service.buildContext('user-1', now);

      expect(prisma.strengthExercise.findMany).not.toHaveBeenCalled();
      expect(context.strength.availableExercises).toEqual([]);
    });
  });

  describe('Activity feedback context', () => {
    it('should load feedback only for recent eligible activities and scope it to the user', async () => {
      prisma.activityFeedback.findMany.mockResolvedValue([
        {
          activityId: 'activity-3',
          rpe: 8,
          legFatigue: 3,
          workoutDifficulty: 'HARD',
          perceivedResponse: 'AS_EXPECTED',
          createdAt: new Date('2026-11-03T10:00:00+08:00'),
          updatedAt: new Date('2026-11-03T10:00:00+08:00'),
        },
      ]);

      const context = await service.buildContext('user-1', now);

      expect(prisma.activityFeedback.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            userId: 'user-1',
            activityId: {
              in: ['activity-1', 'activity-2', 'activity-3'],
            },
          },
          orderBy: {
            updatedAt: 'desc',
          },
        }),
      );

      expect(context.strength.feedback).toHaveLength(1);
      expect(context.strength.feedback[0].activityId).toBe('activity-3');
    });

    it('should not query feedback when there are no eligible running activities', async () => {
      prisma.activity.findMany.mockResolvedValue([
        {
          ...activityRecords[0],
          sportType: 'cycling',
        },
      ]);

      const context = await service.buildContext('user-1', now);

      expect(prisma.activityFeedback.findMany).not.toHaveBeenCalled();
      expect(context.strength.feedback).toEqual([]);
    });
  });
});