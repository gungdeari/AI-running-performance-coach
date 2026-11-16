import {
    BadRequestException,
    ConflictException,
    NotFoundException,
} from '@nestjs/common';

import { StrengthPreferenceService } from './strength-preference.service';

describe('StrengthPreferenceService', () => {
    let service: StrengthPreferenceService;
    let prisma: any;

    const userId = 'user-uuid-1';

    const preference = {
        id: 'preference-uuid-1',
        userId,
        preferredDays: ['WEDNESDAY', 'SUNDAY'],
        sessionDurationMin: 20,
        sessionDurationMax: 35,
        intensity: 'MODERATE',
        equipmentLevel: 'NONE',
        isActive: true,
    };

    beforeEach(() => {
        prisma = {
            strengthPreference: {
                create: jest.fn(),
                findUnique: jest.fn(),
                updateMany: jest.fn(),
                findUniqueOrThrow: jest.fn(),
            },
        };

        service = new StrengthPreferenceService(prisma);
    });

    describe('createPreference', () => {
        it('should create a valid preference', async () => {
            prisma.strengthPreference.create.mockResolvedValue(
                preference,
            );

            const result = await service.createPreference(
                userId,
                {
                    preferredDays: ['WEDNESDAY', 'SUNDAY'],
                    sessionDurationMin: 20,
                    sessionDurationMax: 35,
                    intensity: 'MODERATE',
                    equipmentLevel: 'NONE',
                },
            );

            expect(result).toEqual(preference);
            expect(
                prisma.strengthPreference.create,
            ).toHaveBeenCalledWith({
                data: {
                    userId,
                    preferredDays: ['WEDNESDAY', 'SUNDAY'],
                    sessionDurationMin: 20,
                    sessionDurationMax: 35,
                    intensity: 'MODERATE',
                    equipmentLevel: 'NONE',
                    isActive: true,
                },
            });
        });

        it('should reject invalid preference input', async () => {
            await expect(
                service.createPreference(userId, {
                    preferredDays: [],
                    sessionDurationMin: 20,
                    sessionDurationMax: 35,
                    intensity: 'MODERATE',
                    equipmentLevel: 'NONE',
                }),
            ).rejects.toBeInstanceOf(BadRequestException);

            expect(
                prisma.strengthPreference.create,
            ).not.toHaveBeenCalled();
        });

        it('should reject duplicate preferences', async () => {
            prisma.strengthPreference.create.mockRejectedValue({
                code: 'P2002',
            });

            await expect(
                service.createPreference(userId, {
                    preferredDays: ['WEDNESDAY'],
                    sessionDurationMin: 20,
                    sessionDurationMax: 35,
                    intensity: 'MODERATE',
                    equipmentLevel: 'NONE',
                }),
            ).rejects.toBeInstanceOf(ConflictException);
        });

        it('should reject an empty user ID', async () => {
            await expect(
                service.createPreference('', {
                    preferredDays: ['WEDNESDAY'],
                    sessionDurationMin: 20,
                    sessionDurationMax: 35,
                    intensity: 'MODERATE',
                    equipmentLevel: 'NONE',
                }),
            ).rejects.toBeInstanceOf(BadRequestException);
        });
    });

    describe('getPreference', () => {
        it('should return the preference belonging to the user', async () => {
            prisma.strengthPreference.findUnique.mockResolvedValue(
                preference,
            );

            const result = await service.getPreference(userId);

            expect(result).toEqual(preference);
            expect(
                prisma.strengthPreference.findUnique,
            ).toHaveBeenCalledWith({
                where: { userId },
            });
        });

        it('should return null when preference does not exist', async () => {
            prisma.strengthPreference.findUnique.mockResolvedValue(
                null,
            );

            const result = await service.getPreference(userId);

            expect(result).toBeNull();
        });
    });

    describe('updatePreference', () => {
        it('should update preference while preserving unchanged fields', async () => {
            prisma.strengthPreference.findUnique.mockResolvedValue(
                preference,
            );

            prisma.strengthPreference.updateMany.mockResolvedValue({
                count: 1,
            });

            prisma.strengthPreference.findUniqueOrThrow.mockResolvedValue({
                ...preference,
                intensity: 'LOW',
            });

            const result = await service.updatePreference(
                userId,
                { intensity: 'LOW' },
            );

            expect(
                prisma.strengthPreference.updateMany,
            ).toHaveBeenCalledWith({
                where: {
                    id: preference.id,
                    userId,
                },
                data: {
                    preferredDays: ['WEDNESDAY', 'SUNDAY'],
                    sessionDurationMin: 20,
                    sessionDurationMax: 35,
                    intensity: 'LOW',
                    equipmentLevel: 'NONE',
                    isActive: true,
                },
            });

            expect(result.intensity).toBe('LOW');
        });

        it('should reject update when preference does not exist', async () => {
            prisma.strengthPreference.findUnique.mockResolvedValue(
                null,
            );

            await expect(
                service.updatePreference(userId, {
                    intensity: 'LOW',
                }),
            ).rejects.toBeInstanceOf(NotFoundException);
        });

        it('should reject an update that creates an invalid merged preference', async () => {
            prisma.strengthPreference.findUnique.mockResolvedValue(
                preference,
            );

            await expect(
                service.updatePreference(userId, {
                    preferredDays: [],
                }),
            ).rejects.toBeInstanceOf(BadRequestException);

            expect(
                prisma.strengthPreference.updateMany,
            ).not.toHaveBeenCalled();
        });

        it('should reject update when the record changes concurrently', async () => {
            prisma.strengthPreference.findUnique.mockResolvedValue(
                preference,
            );

            prisma.strengthPreference.updateMany.mockResolvedValue({
                count: 0,
            });

            await expect(
                service.updatePreference(userId, {
                    intensity: 'LOW',
                }),
            ).rejects.toBeInstanceOf(ConflictException);
        });

        it('should allow deactivating preference and clearing preferred days together', async () => {
            prisma.strengthPreference.findUnique.mockResolvedValue(
                preference,
            );

            prisma.strengthPreference.updateMany.mockResolvedValue({
                count: 1,
            });

            prisma.strengthPreference.findUniqueOrThrow.mockResolvedValue({
                ...preference,
                preferredDays: [],
                isActive: false,
            });

            const result = await service.updatePreference(
                userId,
                {
                    preferredDays: [],
                    isActive: false,
                },
            );

            expect(result.isActive).toBe(false);
            expect(result.preferredDays).toEqual([]);
        });
    });
});