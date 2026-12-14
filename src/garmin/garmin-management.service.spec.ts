import { ConflictException, NotFoundException } from '@nestjs/common';

import { GarminManagementService } from './garmin-management.service';
import { GarminSyncService } from './garmin-sync.service';
import { PrismaService } from '../prisma/prisma.service';
import { SyncRunQueryDto } from './dto/sync-run-query.dto';

describe('GarminManagementService', () => {
  let service: GarminManagementService;

  let prisma: {
    externalConnection: {
      findFirst: jest.Mock;
    };
    syncRun: {
      findFirst: jest.Mock;
      findMany: jest.Mock;
      count: jest.Mock;
    };
    $transaction: jest.Mock;
  };

  let garminSyncService: {
    syncActivities: jest.Mock;
  };

  const userId = 'user-test-id';
  const connectionId = 'connection-test-id';

  const activeConnection = {
    id: connectionId,
    provider: 'GARMIN',
    status: 'ACTIVE',
    connectedAt: new Date('2026-12-01T00:00:00.000Z'),
    lastSyncedAt: null,
  };

  beforeEach(() => {
    prisma = {
      externalConnection: {
        findFirst: jest.fn().mockResolvedValue(activeConnection),
      },
      syncRun: {
        findFirst: jest.fn().mockResolvedValue(null),
        findMany: jest.fn().mockResolvedValue([]),
        count: jest.fn().mockResolvedValue(0),
      },
      $transaction: jest.fn().mockResolvedValue([[], 0]),
    };

    garminSyncService = {
      syncActivities: jest.fn().mockResolvedValue({
        syncRunId: 'sync-run-test-id',
        status: 'SUCCEEDED',
        activitiesFetched: 10,
        activitiesCreated: 10,
        activitiesUpdated: 0,
        activitiesInvalid: 0,
        activitiesDuplicates: 0,
      }),
    };

    service = new GarminManagementService(
      prisma as unknown as PrismaService,
      garminSyncService as unknown as GarminSyncService,
    );
  });

  describe('getStatus', () => {
    it('should return disconnected status when no connection exists', async () => {
      prisma.externalConnection.findFirst.mockResolvedValue(null);

      const result = await service.getStatus(userId);

      expect(result).toEqual({
        connected: false,
        connection: null,
        latestSync: null,
      });

      expect(prisma.syncRun.findFirst).not.toHaveBeenCalled();
    });

    it('should return connection and latest sync status', async () => {
      const latestSync = {
        id: 'sync-run-1',
        status: 'SUCCEEDED',
      };

      prisma.syncRun.findFirst.mockResolvedValue(latestSync);

      const result = await service.getStatus(userId);

      expect(result.connected).toBe(true);
      expect(result.connection).toEqual(activeConnection);
      expect(result.latestSync).toEqual(latestSync);
    });
  });

  describe('syncActivities', () => {
    it('should synchronize activities successfully', async () => {
      const result = await service.syncActivities(userId);

      expect(garminSyncService.syncActivities).toHaveBeenCalledWith(
        userId,
        connectionId,
      );

      expect(result.status).toBe('SUCCEEDED');
      expect(result.activitiesCreated).toBe(10);
    });

    it('should throw NotFoundException when no active connection exists', async () => {
      prisma.externalConnection.findFirst.mockResolvedValue(null);

      await expect(service.syncActivities(userId)).rejects.toBeInstanceOf(
        NotFoundException,
      );

      expect(garminSyncService.syncActivities).not.toHaveBeenCalled();
    });

    it('should throw ConflictException when another sync is running', async () => {
      prisma.syncRun.findFirst.mockResolvedValue({
        id: 'running-sync-id',
        startedAt: new Date(),
      });

      await expect(service.syncActivities(userId)).rejects.toBeInstanceOf(
        ConflictException,
      );

      expect(garminSyncService.syncActivities).not.toHaveBeenCalled();
    });
  });

  describe('getSyncRuns', () => {
    it('should return paginated synchronization history', async () => {
      const items = [
        {
          id: 'sync-run-1',
          status: 'SUCCEEDED',
          activitiesFetched: 10,
        },
      ];

      prisma.$transaction.mockResolvedValue([items, 25]);

      const query = new SyncRunQueryDto();

      const result = await service.getSyncRuns(userId, query);

      expect(result).toEqual({
        data: items,
        pagination: {
          page: 1,
          limit: 20,
          total: 25,
          totalPages: 2,
          hasNextPage: true,
          hasPreviousPage: false,
        },
      });
    });

    it('should return correct pagination for the last page', async () => {
      prisma.$transaction.mockResolvedValue([[], 25]);

      const query = Object.assign(new SyncRunQueryDto(), {
        page: 2,
        limit: 20,
      });

      const result = await service.getSyncRuns(userId, query);

      expect(result.pagination).toEqual({
        page: 2,
        limit: 20,
        total: 25,
        totalPages: 2,
        hasNextPage: false,
        hasPreviousPage: true,
      });
    });

    it('should return empty history when no sync runs exist', async () => {
      prisma.$transaction.mockResolvedValue([[], 0]);

      const result = await service.getSyncRuns(userId, new SyncRunQueryDto());

      expect(result.data).toEqual([]);
      expect(result.pagination.total).toBe(0);
      expect(result.pagination.totalPages).toBe(0);
    });
  });
});
