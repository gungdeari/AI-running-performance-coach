import { ConflictException } from '@nestjs/common';

import { TrainingGoalsService } from './training-goals.service';

describe('TrainingGoalsService', () => {
    const prisma = {
        trainingGoal: {
        create: jest.fn(),
        findFirst: jest.fn(),
        findMany: jest.fn(),
        updateMany: jest.fn(),
        findUniqueOrThrow: jest.fn(),
        },
    };

    let service: TrainingGoalsService;

    beforeEach(() => {
        jest.clearAllMocks();
        service = new TrainingGoalsService(prisma as any);
    });

    it('should create a training goal', async () => {
        const goal = { id: 'goal-1', status: 'ACTIVE' };

        prisma.trainingGoal.create.mockResolvedValue(goal);

        await expect(
        service.createGoal('user-1', {
            targetDistanceM: 5000,
            targetTimeSeconds: 1800,
        }),
        ).resolves.toEqual(goal);

        expect(prisma.trainingGoal.create).toHaveBeenCalledWith(
        expect.objectContaining({
            data: expect.objectContaining({
            userId: 'user-1',
            targetDistanceM: 5000,
            targetTimeSeconds: 1800,
            }),
        }),
        );
    });

    it('should reject a second active goal', async () => {
        prisma.trainingGoal.create.mockRejectedValue({
        code: 'P2002',
        });

        await expect(
        service.createGoal('user-1', {
            targetDistanceM: 10000,
        }),
        ).rejects.toThrow(ConflictException);
    });

    it('should reject empty user ID', async () => {
        await expect(
        service.createGoal('', {
            targetDistanceM: 5000,
        }),
        ).rejects.toThrow();
    });
});