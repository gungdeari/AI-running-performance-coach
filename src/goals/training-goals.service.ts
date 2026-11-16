import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
  
import { PrismaService } from '../prisma/prisma.service';
  
import {
    TRAINING_GOAL_TERMINAL_STATUSES,
    TRAINING_GOAL_TIMEZONE,
} from './training-goals.constants';
  
import {
    validateTrainingGoalInput,
} from './training-goals.rules';
  
import type {
    CreateTrainingGoalInput,
    TrainingGoalTerminalStatus,
    UpdateTrainingGoalInput,
} from './training-goals.types';
  
function isUniqueConstraintError(error: unknown): boolean {
    return (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002'
    );
}
  
function getLocalDateKey(date: Date): string {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: TRAINING_GOAL_TIMEZONE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).formatToParts(date);
  
    const values = Object.fromEntries(
        parts.map((part) => [part.type, part.value]),
    );
  
    return `${values.year}-${values.month}-${values.day}`;
}
  
function toDateKey(date: Date | null): string | null {
    return date?.toISOString().slice(0, 10) ?? null;
}
  
@Injectable()
export class TrainingGoalsService {
    constructor(private readonly prisma: PrismaService) {}
  
    async createGoal(
      userId: string,
      input: CreateTrainingGoalInput,
    ) {
        if (!userId.trim()) {
            throw new BadRequestException('User ID is required.');
        }
    
        let validatedInput: CreateTrainingGoalInput;
    
        try {
            validatedInput = validateTrainingGoalInput(input);
        } catch (error) {
            throw new BadRequestException(
            error instanceof Error
                ? error.message
                : 'Invalid training goal.',
            );
        }
    
        try {
            return await this.prisma.trainingGoal.create({
            data: {
                userId,
                targetDistanceM: validatedInput.targetDistanceM,
                targetTimeSeconds:
                validatedInput.targetTimeSeconds,
                eventName: validatedInput.eventName,
                eventDate: validatedInput.eventDate
                ? new Date(
                    `${validatedInput.eventDate}T00:00:00.000Z`,
                    )
                : null,
            },
            });
        } catch (error) {
            if (isUniqueConstraintError(error)) {
            throw new ConflictException(
                'An active training goal already exists.',
            );
            }
    
            throw error;
        }
    }
  
    async getActiveGoal(userId: string) {
        return this.prisma.trainingGoal.findFirst({
            where: {
            userId,
            status: 'ACTIVE',
            },
        });
    }
  
    async getGoalHistory(userId: string) {
        return this.prisma.trainingGoal.findMany({
            where: { userId },
            orderBy: { createdAt: 'desc' },
        });
    }
  
    async updateActiveGoal(
      userId: string,
      goalId: string,
      input: UpdateTrainingGoalInput,
    ) {
        const current = await this.prisma.trainingGoal.findFirst({
            where: {
                id: goalId,
                userId,
                status: 'ACTIVE',
            },
        });
    
        if (!current) {
            throw new NotFoundException(
                'Active training goal not found.',
            );
        }
  
        const mergedInput: CreateTrainingGoalInput = {
            targetDistanceM:
            input.targetDistanceM ??
            Number(current.targetDistanceM),
    
            targetTimeSeconds:
            input.targetTimeSeconds === undefined
                ? current.targetTimeSeconds
                : input.targetTimeSeconds,
    
            eventName:
            input.eventName === undefined
                ? current.eventName
                : input.eventName,
    
            eventDate:
            input.eventDate === undefined
                ? toDateKey(current.eventDate)
                : input.eventDate,
        };
  
        let validatedInput: CreateTrainingGoalInput;
    
        try {
            validatedInput = validateTrainingGoalInput(
            mergedInput,
            );
        } catch (error) {
            throw new BadRequestException(
            error instanceof Error
                ? error.message
                : 'Invalid training goal.',
            );
        }
  
        const result = await this.prisma.trainingGoal.updateMany({
            where: {
            id: goalId,
            userId,
            status: 'ACTIVE',
            },
            data: {
            targetDistanceM: validatedInput.targetDistanceM,
            targetTimeSeconds:
                validatedInput.targetTimeSeconds,
            eventName: validatedInput.eventName,
            eventDate: validatedInput.eventDate
                ? new Date(
                    `${validatedInput.eventDate}T00:00:00.000Z`,
                )
                : null,
            },
        });
  
        if (result.count === 0) {
            throw new ConflictException(
            'Training goal is no longer active.',
            );
        }
  
        return this.prisma.trainingGoal.findUniqueOrThrow({
            where: { id: goalId },
        });
    }
  
    async transitionGoalStatus(
      userId: string,
      goalId: string,
      status: TrainingGoalTerminalStatus,
      now: Date = new Date(),
    ) {
        if (
            !TRAINING_GOAL_TERMINAL_STATUSES.some(
            (allowed) => allowed === status,
            )
        ) {
            throw new BadRequestException(
            'Invalid terminal goal status.',
            );
        }
  
        if (!Number.isFinite(now.getTime())) {
            throw new BadRequestException(
            'Invalid reference date.',
            );
        }
  
        const current = await this.prisma.trainingGoal.findFirst({
            where: {
            id: goalId,
            userId,
            status: 'ACTIVE',
            },
        });
  
        if (!current) {
            const existing = await this.prisma.trainingGoal.findFirst({
            where: { id: goalId, userId },
            });
    
            if (!existing) {
            throw new NotFoundException(
                'Training goal not found.',
            );
            }
    
            throw new ConflictException(
            'Only active goals can change status.',
            );
        }
  
        if (status === 'EXPIRED') {
            const eventDate = toDateKey(current.eventDate);
    
            if (
            !eventDate ||
            eventDate > getLocalDateKey(now)
            ) {
            throw new BadRequestException(
                'Only goals with a passed event date can expire.',
            );
            }
        }
  
        const result = await this.prisma.trainingGoal.updateMany({
            where: {
            id: goalId,
            userId,
            status: 'ACTIVE',
            },
            data: { status },
        });
  
        if (result.count === 0) {
            throw new ConflictException(
            'Training goal status has already changed.',
            );
        }
  
        return this.prisma.trainingGoal.findUniqueOrThrow({
            where: { id: goalId },
        });
    }
}