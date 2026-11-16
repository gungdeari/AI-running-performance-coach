import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';

import {
    getCompatibleEquipmentLevels,
    validateListStrengthExercisesInput,
} from './strength-exercise.rules';

import type {
    ListStrengthExercisesInput,
    ExerciseEquipmentLevelValue,
} from './strength-exercise.types';

@Injectable()
export class StrengthExerciseService {
    constructor(private readonly prisma: PrismaService) {}

    async listAvailableExercises(
        input: ListStrengthExercisesInput,
    ) {
        let normalized: ListStrengthExercisesInput;

        try {
            normalized = validateListStrengthExercisesInput(input);
        } catch (error) {
            throw new BadRequestException(
                error instanceof Error
                    ? error.message
                    : 'Invalid exercise filters.',
            );
        }

        const compatibleEquipment =
            getCompatibleEquipmentLevels(normalized.equipmentLevel);

        return this.prisma.strengthExercise.findMany({
            where: {
                isActive: true,
                equipmentRequirement: {
                    in: compatibleEquipment,
                },
                ...(normalized.difficulty && {
                    difficulty: normalized.difficulty,
                }),
                ...(normalized.exerciseType && {
                    exerciseType: normalized.exerciseType,
                }),
                ...(normalized.targetAreas?.length && {
                    targetAreas: {
                        hasSome: normalized.targetAreas,
                    },
                }),
            },
            orderBy: {
                name: 'asc',
            },
        });
    }

    async getExerciseBySlug(
        slug: string,
        equipmentLevel: ExerciseEquipmentLevelValue,
    ) {
        if (
            typeof slug !== 'string' ||
            !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
        ) {
            throw new BadRequestException('Invalid exercise slug.');
        }

        let compatibleEquipment: ExerciseEquipmentLevelValue[];

        try {
            const normalized = validateListStrengthExercisesInput({
                equipmentLevel,
            });

            compatibleEquipment = getCompatibleEquipmentLevels(
                normalized.equipmentLevel,
            );
        } catch (error) {
            throw new BadRequestException(
                error instanceof Error
                    ? error.message
                    : 'Invalid equipment level.',
            );
        }

        const exercise = await this.prisma.strengthExercise.findFirst({
            where: {
                slug,
                isActive: true,
                equipmentRequirement: {
                    in: compatibleEquipment,
                },
            },
        });

        if (!exercise) {
            throw new NotFoundException(
                'Available strength exercise not found.',
            );
        }

        return exercise;
    }
}