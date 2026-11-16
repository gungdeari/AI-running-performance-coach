import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';

import {
    validateStrengthPreferenceInput,
    validateStrengthPreferenceUpdateInput,
} from './strength-preference.rules';

import type {
    CreateStrengthPreferenceInput,
    UpdateStrengthPreferenceInput,
} from './strength-preference.types';

function isUniqueConstraintError(error: unknown): boolean {
    return (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002'
    );
}

@Injectable()
export class StrengthPreferenceService {
    constructor(private readonly prisma: PrismaService) {}

    private validateUserId(userId: string): void {
        if (!userId?.trim()) {
            throw new BadRequestException('User ID is required.');
        }
    }

    async createPreference(
        userId: string,
        input: CreateStrengthPreferenceInput,
    ) {
        this.validateUserId(userId);

        let normalized: CreateStrengthPreferenceInput;

        try {
            normalized = validateStrengthPreferenceInput(input);
        } catch (error) {
            throw new BadRequestException(
                error instanceof Error
                    ? error.message
                    : 'Invalid strength preference.',
            );
        }

        try {
            return await this.prisma.strengthPreference.create({
                data: {
                    userId,
                    preferredDays: normalized.preferredDays,
                    sessionDurationMin:
                        normalized.sessionDurationMin,
                    sessionDurationMax:
                        normalized.sessionDurationMax,
                    intensity: normalized.intensity,
                    equipmentLevel: normalized.equipmentLevel,
                    isActive: normalized.isActive ?? true,
                },
            });
        } catch (error) {
            if (isUniqueConstraintError(error)) {
                throw new ConflictException(
                    'Strength preference already exists for this user.',
                );
            }

            throw error;
        }
    }

    async getPreference(userId: string) {
        this.validateUserId(userId);

        return this.prisma.strengthPreference.findUnique({
            where: { userId },
        });
    }

    async updatePreference(
        userId: string,
        input: UpdateStrengthPreferenceInput,
    ) {
        this.validateUserId(userId);

        let normalized: UpdateStrengthPreferenceInput;

        try {
            normalized =
                validateStrengthPreferenceUpdateInput(input);
        } catch (error) {
            throw new BadRequestException(
                error instanceof Error
                    ? error.message
                    : 'Invalid strength preference.',
            );
        }

        const current =
            await this.prisma.strengthPreference.findUnique({
                where: { userId },
            });

        if (!current) {
            throw new NotFoundException(
                'Strength preference not found.',
            );
        }

        let validated: CreateStrengthPreferenceInput;

        try {
            validated = validateStrengthPreferenceInput({
                preferredDays:
                    normalized.preferredDays ?? current.preferredDays,
                sessionDurationMin:
                    normalized.sessionDurationMin ??
                    current.sessionDurationMin,
                sessionDurationMax:
                    normalized.sessionDurationMax ??
                    current.sessionDurationMax,
                intensity:
                    normalized.intensity ?? current.intensity,
                equipmentLevel:
                    normalized.equipmentLevel ??
                    current.equipmentLevel,
                isActive:
                    normalized.isActive ?? current.isActive,
            });
        } catch (error) {
            throw new BadRequestException(
                error instanceof Error
                    ? error.message
                    : 'Invalid strength preference.',
            );
        }

        const result =
            await this.prisma.strengthPreference.updateMany({
                where: {
                    id: current.id,
                    userId,
                },
                data: validated,
            });

        if (result.count === 0) {
            throw new ConflictException(
                'Strength preference could not be updated.',
            );
        }

        return this.prisma.strengthPreference.findUniqueOrThrow({
            where: { id: current.id },
        });
    }
}