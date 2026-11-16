import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
    hasFeedbackContent,
    validateFeedbackInput,
} from './feedback.rules';
import {
    CreateActivityFeedbackInput,
    UpdateActivityFeedbackInput,
} from './feedback.types';
  
function isUniqueConstraintError(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'P2002'
    );
}
  
@Injectable()
export class FeedbackService {
    constructor(private readonly prisma: PrismaService) {}
  
    private validateIdentifiers(
        userId: string,
        activityId: string,
    ): void {
        if (!userId?.trim() || !activityId?.trim()) {
            throw new BadRequestException(
            'User ID and activity ID are required.',
            );
        }
    }
  
    private async ensureActivityOwnership(
        userId: string,
        activityId: string,
    ): Promise<void> {
        const activity = await this.prisma.activity.findFirst({
            where: {
            id: activityId,
            userId,
            },
            select: {
            id: true,
            },
        });
    
        if (!activity) {
            throw new NotFoundException('Activity not found.');
        }
    }
  
    async createFeedback(
        userId: string,
        activityId: string,
        input: CreateActivityFeedbackInput,
    ) {
        this.validateIdentifiers(userId, activityId);
    
        const normalized = validateFeedbackInput(input);
    
        if (!hasFeedbackContent(normalized)) {
            throw new BadRequestException(
            'Feedback must contain at least one non-empty field.',
            );
        }
  
        await this.ensureActivityOwnership(userId, activityId);
    
        try {
            return await this.prisma.activityFeedback.create({
            data: {
                userId,
                activityId,
                ...normalized,
            },
            });
        } catch (error) {
            if (isUniqueConstraintError(error)) {
            throw new ConflictException(
                'Feedback already exists for this activity.',
            );
            }
    
            throw error;
        }
    }
  
    async getFeedbackByActivity(
        userId: string,
        activityId: string,
    ) {
        this.validateIdentifiers(userId, activityId);
    
        await this.ensureActivityOwnership(userId, activityId);
    
        return this.prisma.activityFeedback.findFirst({
            where: {
            userId,
            activityId,
            },
        });
    }
  
    async updateFeedback(
        userId: string,
        activityId: string,
        input: UpdateActivityFeedbackInput,
    ) {
        this.validateIdentifiers(userId, activityId);
    
        const normalized = validateFeedbackInput(input);
    
        const existing = await this.prisma.activityFeedback.findFirst({
            where: {
            userId,
            activityId,
            },
        });
    
        if (!existing) {
            throw new NotFoundException(
            'Feedback not found for this activity.',
            );
        }
    
        const updatedContent = {
            ...existing,
            ...normalized,
        };
  
        if (!hasFeedbackContent(updatedContent)) {
            throw new BadRequestException(
            'Feedback must contain at least one non-empty field.',
            );
        }
  
        const result = await this.prisma.activityFeedback.updateMany({
            where: {
              id: existing.id,
              userId,
              activityId,
            },
            data: normalized,
        });
      
        if (result.count === 0) {
            throw new NotFoundException(
              'Feedback not found for this activity.',
            );
        }
      
        return this.prisma.activityFeedback.findUniqueOrThrow({
            where: {
              id: existing.id,
            },
        });
    }
}