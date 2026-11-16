
import {
    BadRequestException,
    ConflictException,
    NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { FeedbackService } from './feedback.service';
  
  describe('FeedbackService', () => {
    let service: FeedbackService;
  
    const prismaMock = {
        activity: {
            findFirst: jest.fn(),
        },
        activityFeedback: {
            create: jest.fn(),
            findFirst: jest.fn(),
            updateMany: jest.fn(),
            findUniqueOrThrow: jest.fn(),
        },
    };
  
    const userId = 'user-uuid';
    const activityId = 'activity-uuid';
  
    const existingFeedback = {
        id: 'feedback-uuid',
        userId,
        activityId,
        rpe: 7,
        legFatigue: 5,
        workoutDifficulty: 'MODERATE',
        perceivedResponse: 'AS_EXPECTED',
        notes: 'Felt good',
        createdAt: new Date(),
        updatedAt: new Date(),
    };
  
    beforeEach(() => {
        jest.clearAllMocks();
    
        service = new FeedbackService(
            prismaMock as unknown as PrismaService,
        );
    });
  
    describe('createFeedback', () => {
        it('should create feedback for an owned activity', async () => {
            prismaMock.activity.findFirst.mockResolvedValue({
                id: activityId,
            });
    
            prismaMock.activityFeedback.create.mockResolvedValue(
                existingFeedback,
            );
    
            const result = await service.createFeedback(
                userId,
                activityId,
                { rpe: 8 },
            );
    
            expect(result).toEqual(existingFeedback);
    
            expect(
                prismaMock.activityFeedback.create,
            ).toHaveBeenCalledWith({
                data: {
                    userId,
                    activityId,
                    rpe: 8,
                },
            });
        });
  
        it('should reject an activity not owned by the user', async () => {
            prismaMock.activity.findFirst.mockResolvedValue(null);
    
            await expect(
            service.createFeedback(userId, activityId, {
                rpe: 8,
            }),
            ).rejects.toThrow(NotFoundException);
    
            expect(
            prismaMock.activityFeedback.create,
            ).not.toHaveBeenCalled();
        });
  
        it('should reject feedback containing only null values', async () => {
            await expect(
            service.createFeedback(userId, activityId, {
                rpe: null,
                notes: null,
            }),
            ).rejects.toThrow(BadRequestException);
    
            expect(
            prismaMock.activity.findFirst,
            ).not.toHaveBeenCalled();
        });
  
        it('should reject duplicate feedback', async () => {
            prismaMock.activity.findFirst.mockResolvedValue({
            id: activityId,
            });
    
            prismaMock.activityFeedback.create.mockRejectedValue({
            code: 'P2002',
            });
    
            await expect(
            service.createFeedback(userId, activityId, {
                rpe: 8,
            }),
            ).rejects.toThrow(ConflictException);
        });
    });
  
    describe('getFeedbackByActivity', () => {
        it('should return feedback for an owned activity', async () => {
            prismaMock.activity.findFirst.mockResolvedValue({
            id: activityId,
            });
    
            prismaMock.activityFeedback.findFirst.mockResolvedValue(
            existingFeedback,
            );
    
            const result = await service.getFeedbackByActivity(
            userId,
            activityId,
            );
    
            expect(result).toEqual(existingFeedback);
    
            expect(
            prismaMock.activityFeedback.findFirst,
            ).toHaveBeenCalledWith({
            where: {
                userId,
                activityId,
            },
            });
        });
  
        it('should return null when feedback does not exist', async () => {
            prismaMock.activity.findFirst.mockResolvedValue({
            id: activityId,
            });
    
            prismaMock.activityFeedback.findFirst.mockResolvedValue(null);
    
            const result = await service.getFeedbackByActivity(
            userId,
            activityId,
            );
    
            expect(result).toBeNull();
        });
  
        it('should reject an activity not owned by the user', async () => {
            prismaMock.activity.findFirst.mockResolvedValue(null);
    
            await expect(
            service.getFeedbackByActivity(userId, activityId),
            ).rejects.toThrow(NotFoundException);
        });
    });
  
    describe('updateFeedback', () => {
      it('should update only the provided fields', async () => {
        prismaMock.activityFeedback.findFirst.mockResolvedValue(
            existingFeedback,
        );
  
        prismaMock.activityFeedback.updateMany.mockResolvedValue({
            count: 1,
        });
  
        const updatedFeedback = {
            ...existingFeedback,
            rpe: 8,
        };
  
        prismaMock.activityFeedback.findUniqueOrThrow.mockResolvedValue(
            updatedFeedback,
        );
  
        const result = await service.updateFeedback(
            userId,
            activityId,
            { rpe: 8 },
        );
  
        expect(result).toEqual(updatedFeedback);
  
        expect(
            prismaMock.activityFeedback.updateMany,
        ).toHaveBeenCalledWith({
            where: {
                id: existingFeedback.id,
                userId,
                activityId,
            },
            data: {
                rpe: 8,
            },
            });
        });
  
        it('should preserve existing fields when updating partially', async () => {
            prismaMock.activityFeedback.findFirst.mockResolvedValue(
            existingFeedback,
            );
    
            prismaMock.activityFeedback.updateMany.mockResolvedValue({
            count: 1,
            });
    
            prismaMock.activityFeedback.findUniqueOrThrow.mockResolvedValue({
            ...existingFeedback,
            notes: 'Updated notes',
            });
    
            await service.updateFeedback(userId, activityId, {
            notes: '  Updated notes  ',
            });
    
            expect(
            prismaMock.activityFeedback.updateMany,
            ).toHaveBeenCalledWith(
            expect.objectContaining({
                data: {
                notes: 'Updated notes',
                },
            }),
            );
        });
  
        it('should allow clearing an individual field with null', async () => {
            prismaMock.activityFeedback.findFirst.mockResolvedValue(
            existingFeedback,
            );
    
            prismaMock.activityFeedback.updateMany.mockResolvedValue({
            count: 1,
            });
    
            prismaMock.activityFeedback.findUniqueOrThrow.mockResolvedValue({
            ...existingFeedback,
            rpe: null,
            });
    
            await service.updateFeedback(userId, activityId, {
            rpe: null,
            });
    
            expect(
            prismaMock.activityFeedback.updateMany,
            ).toHaveBeenCalledWith(
            expect.objectContaining({
                data: {
                rpe: null,
                },
            }),
            );
        });
  
        it('should reject an update that removes all feedback content', async () => {
            prismaMock.activityFeedback.findFirst.mockResolvedValue({
            ...existingFeedback,
            rpe: 7,
            legFatigue: null,
            workoutDifficulty: null,
            perceivedResponse: null,
            notes: null,
            });
    
            await expect(
            service.updateFeedback(userId, activityId, {
                rpe: null,
            }),
            ).rejects.toThrow(BadRequestException);
    
            expect(
            prismaMock.activityFeedback.updateMany,
            ).not.toHaveBeenCalled();
        });
  
        it('should reject an update when feedback does not exist', async () => {
            prismaMock.activityFeedback.findFirst.mockResolvedValue(null);
    
            await expect(
            service.updateFeedback(userId, activityId, {
                rpe: 8,
            }),
            ).rejects.toThrow(NotFoundException);
    
            expect(
            prismaMock.activityFeedback.updateMany,
            ).not.toHaveBeenCalled();
        });
  
        it('should reject an update when the feedback was deleted concurrently', async () => {
            prismaMock.activityFeedback.findFirst.mockResolvedValue(
            existingFeedback,
            );
    
            prismaMock.activityFeedback.updateMany.mockResolvedValue({
            count: 0,
            });
    
            await expect(
            service.updateFeedback(userId, activityId, {
                rpe: 8,
            }),
            ).rejects.toThrow(NotFoundException);
        });
    });
});  