import {
    BadRequestException,
    NotFoundException,
} from '@nestjs/common';

import { StrengthExerciseService } from './strength-exercise.service';

describe('StrengthExerciseService', () => {
    let service: StrengthExerciseService;
    let prisma: any;

    const exercise = {
        id: 'exercise-uuid-1',
        slug: 'bodyweight-squat',
        name: 'Bodyweight Squat',
        description: 'A basic squat exercise.',
        targetAreas: ['QUADRICEPS', 'GLUTES'],
        difficulty: 'EASY',
        equipmentRequirement: 'NONE',
        exerciseType: 'STRENGTH',
        defaultSets: 3,
        defaultReps: 12,
        defaultDurationSeconds: null,
        isActive: true,
    };

    beforeEach(() => {
        prisma = {
            strengthExercise: {
                findMany: jest.fn(),
                findFirst: jest.fn(),
            },
        };

        service = new StrengthExerciseService(prisma);
    });

    describe('listAvailableExercises', () => {
        it('should return active exercises compatible with user equipment', async () => {
            prisma.strengthExercise.findMany.mockResolvedValue([
                exercise,
            ]);

            const result = await service.listAvailableExercises({
                equipmentLevel: 'NONE',
            });

            expect(result).toEqual([exercise]);

            expect(
                prisma.strengthExercise.findMany,
            ).toHaveBeenCalledWith({
                where: {
                    isActive: true,
                    equipmentRequirement: {
                        in: ['NONE'],
                    },
                },
                orderBy: {
                    name: 'asc',
                },
            });
        });

        it('should include compatible equipment for MINIMAL users', async () => {
            prisma.strengthExercise.findMany.mockResolvedValue([]);

            await service.listAvailableExercises({
                equipmentLevel: 'MINIMAL',
            });

            expect(
                prisma.strengthExercise.findMany,
            ).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: expect.objectContaining({
                        equipmentRequirement: {
                            in: ['NONE', 'MINIMAL'],
                        },
                    }),
                }),
            );
        });

        it('should apply optional exercise filters', async () => {
            prisma.strengthExercise.findMany.mockResolvedValue([]);

            await service.listAvailableExercises({
                equipmentLevel: 'FULL',
                difficulty: 'MODERATE',
                exerciseType: 'STRENGTH',
                targetAreas: ['GLUTES', 'CORE'],
            });

            expect(
                prisma.strengthExercise.findMany,
            ).toHaveBeenCalledWith({
                where: {
                    isActive: true,
                    equipmentRequirement: {
                        in: ['NONE', 'MINIMAL', 'FULL'],
                    },
                    difficulty: 'MODERATE',
                    exerciseType: 'STRENGTH',
                    targetAreas: {
                        hasSome: ['GLUTES', 'CORE'],
                    },
                },
                orderBy: {
                    name: 'asc',
                },
            });
        });

        it('should reject invalid filters', async () => {
            await expect(
                service.listAvailableExercises({
                    equipmentLevel: 'INVALID',
                } as any),
            ).rejects.toBeInstanceOf(BadRequestException);

            expect(
                prisma.strengthExercise.findMany,
            ).not.toHaveBeenCalled();
        });
    });

    describe('getExerciseBySlug', () => {
        it('should return an available exercise', async () => {
            prisma.strengthExercise.findFirst.mockResolvedValue(
                exercise,
            );

            const result = await service.getExerciseBySlug(
                'bodyweight-squat',
                'NONE',
            );

            expect(result).toEqual(exercise);

            expect(
                prisma.strengthExercise.findFirst,
            ).toHaveBeenCalledWith({
                where: {
                    slug: 'bodyweight-squat',
                    isActive: true,
                    equipmentRequirement: {
                        in: ['NONE'],
                    },
                },
            });
        });

        it('should reject invalid slug', async () => {
            await expect(
                service.getExerciseBySlug('Bodyweight Squat', 'NONE'),
            ).rejects.toBeInstanceOf(BadRequestException);
        });

        it('should reject unsupported equipment level', async () => {
            await expect(
                service.getExerciseBySlug(
                    'bodyweight-squat',
                    'INVALID' as any,
                ),
            ).rejects.toBeInstanceOf(BadRequestException);
        });

        it('should not return inactive or incompatible exercises', async () => {
            prisma.strengthExercise.findFirst.mockResolvedValue(null);

            await expect(
                service.getExerciseBySlug(
                    'bodyweight-squat',
                    'NONE',
                ),
            ).rejects.toBeInstanceOf(NotFoundException);
        });
    });
});