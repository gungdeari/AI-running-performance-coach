import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { GarminSyncService } from './garmin-sync.service';
import { SyncRunQueryDto } from './dto/sync-run-query.dto';

@Injectable()
export class GarminManagementService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly garminSyncService: GarminSyncService,
  ) {}

  private async findActiveConnection(userId: string) {
    const connection = await this.prisma.externalConnection.findFirst({
      where: {
        userId,
        provider: 'GARMIN',
        status: 'ACTIVE',
      },
    });

    if (!connection) {
      throw new NotFoundException('Active Garmin connection not found.');
    }

    return connection;
  }

  async getStatus(userId: string) {
    const connection = await this.prisma.externalConnection.findFirst({
      where: {
        userId,
        provider: 'GARMIN',
      },
      select: {
        id: true,
        provider: true,
        status: true,
        connectedAt: true,
        lastSyncedAt: true,
      },
    });

    if (!connection) {
      return {
        connected: false,
        connection: null,
        latestSync: null,
      };
    }

    const latestSync = await this.prisma.syncRun.findFirst({
      where: {
        userId,
        externalConnectionId: connection.id,
      },
      orderBy: {
        startedAt: 'desc',
      },
      select: {
        id: true,
        status: true,
        startedAt: true,
        completedAt: true,
        activitiesFetched: true,
        activitiesCreated: true,
        activitiesUpdated: true,
        errorCode: true,
        errorMessage: true,
      },
    });

    return {
      connected: connection.status === 'ACTIVE',
      connection,
      latestSync,
    };
  }

  async syncActivities(userId: string) {
    const connection = await this.findActiveConnection(userId);

    const runningSync = await this.prisma.syncRun.findFirst({
      where: {
        userId,
        externalConnectionId: connection.id,
        status: 'RUNNING',
      },
      select: {
        id: true,
        startedAt: true,
      },
    });

    if (runningSync) {
      throw new ConflictException(
        'A Garmin synchronization is already running.',
      );
    }

    return this.garminSyncService.syncActivities(userId, connection.id);
  }

  async getSyncRuns(userId: string, query: SyncRunQueryDto) {
    const { page, limit } = query;
    const skip = (page - 1) * limit;

    const where = {
      userId,
      externalConnection: {
        is: {
          provider: 'GARMIN' as const,
        },
      },
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.syncRun.findMany({
        where,
        orderBy: {
          startedAt: 'desc',
        },
        skip,
        take: limit,
        select: {
          id: true,
          status: true,
          startedAt: true,
          completedAt: true,
          activitiesFetched: true,
          activitiesCreated: true,
          activitiesUpdated: true,
          errorCode: true,
          errorMessage: true,
        },
      }),
      this.prisma.syncRun.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    };
  }
}
