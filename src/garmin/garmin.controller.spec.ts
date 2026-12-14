import { GarminController } from './garmin.controller';
import { GarminManagementService } from './garmin-management.service';
import { SyncRunQueryDto } from './dto/sync-run-query.dto';
import type { AuthenticatedUser } from '../auth/auth.types';

describe('GarminController', () => {
  let controller: GarminController;

  let garminManagementService: {
    getStatus: jest.Mock;
    syncActivities: jest.Mock;
    getSyncRuns: jest.Mock;
  };

  const user: AuthenticatedUser = {
    id: 'user-test-id',
    name: 'Test User',
  };

  beforeEach(() => {
    garminManagementService = {
      getStatus: jest.fn().mockResolvedValue({
        connected: true,
        connection: {
          id: 'connection-test-id',
          provider: 'GARMIN',
          status: 'ACTIVE',
        },
        latestSync: null,
      }),

      syncActivities: jest.fn().mockResolvedValue({
        syncRunId: 'sync-run-test-id',
        status: 'SUCCEEDED',
        activitiesFetched: 10,
        activitiesCreated: 10,
        activitiesUpdated: 0,
      }),

      getSyncRuns: jest.fn().mockResolvedValue({
        data: [],
        pagination: {
          page: 1,
          limit: 20,
          total: 0,
          totalPages: 0,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      }),
    };

    controller = new GarminController(
      garminManagementService as unknown as GarminManagementService,
    );
  });

  describe('getStatus', () => {
    it('should return Garmin connection status for current user', async () => {
      const result = await controller.getStatus(user);

      expect(garminManagementService.getStatus).toHaveBeenCalledWith(user.id);

      expect(result).toEqual({
        connected: true,
        connection: {
          id: 'connection-test-id',
          provider: 'GARMIN',
          status: 'ACTIVE',
        },
        latestSync: null,
      });
    });
  });

  describe('syncActivities', () => {
    it('should trigger Garmin synchronization for current user', async () => {
      const result = await controller.syncActivities(user);

      expect(garminManagementService.syncActivities).toHaveBeenCalledWith(
        user.id,
      );

      expect(result).toEqual({
        syncRunId: 'sync-run-test-id',
        status: 'SUCCEEDED',
        activitiesFetched: 10,
        activitiesCreated: 10,
        activitiesUpdated: 0,
      });
    });
  });

  describe('getSyncRuns', () => {
    it('should return synchronization history for current user', async () => {
      const query = Object.assign(new SyncRunQueryDto(), {
        page: 2,
        limit: 10,
      });

      const result = await controller.getSyncRuns(user, query);

      expect(garminManagementService.getSyncRuns).toHaveBeenCalledWith(
        user.id,
        query,
      );

      expect(result).toEqual({
        data: [],
        pagination: {
          page: 1,
          limit: 20,
          total: 0,
          totalPages: 0,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      });
    });
  });
});
