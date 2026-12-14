import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { ExecutionContext } from '@nestjs/common';
import { GarminController } from '../src/garmin/garmin.controller';
import { GarminManagementService } from '../src/garmin/garmin-management.service';
import { AuthSessionGuard } from '../src/auth/auth-session.guard';
import { CsrfGuard } from '../src/common/guards/csrf.guard';
import { ApiResponseInterceptor } from '../src/common/interceptors/api-response.interceptor';
import { GlobalExceptionFilter } from '../src/common/filters/global-exception.filter';
import { requestIdMiddleware } from '../src/common/middleware/request-id.middleware';

describe('Garmin API (e2e)', () => {
    let app: INestApplication<App>;

    let managementService: {
        getStatus: jest.Mock;
        syncActivities: jest.Mock;
        getSyncRuns: jest.Mock;
    };

    const user = {
        id: 'user-test-id',
        name: 'Test User',
    };

    beforeAll(async () => {
        managementService = {
            getStatus: jest.fn(),
            syncActivities: jest.fn(),
            getSyncRuns: jest.fn(),
        };

        const moduleBuilder = Test.createTestingModule({
            controllers: [GarminController],
            providers: [
                {
                provide: GarminManagementService,
                useValue: managementService,
                },
            ],
        })

        .overrideGuard(AuthSessionGuard)
        .useValue({
            canActivate: (context: ExecutionContext): boolean => {
            const req = context.switchToHttp().getRequest();
            req.user = user;
            return true;
            },
        })

        .overrideGuard(CsrfGuard)
        .useValue({
            canActivate: (): boolean => true,
        });

        const moduleFixture: TestingModule = await moduleBuilder.compile();

        app = moduleFixture.createNestApplication();

        app.setGlobalPrefix('api/v1');

        app.use(requestIdMiddleware);

        app.useGlobalPipes(
            new ValidationPipe({
                whitelist: true,
                forbidNonWhitelisted: true,
                transform: true,
            }),
        );

        app.useGlobalInterceptors(new ApiResponseInterceptor());
        app.useGlobalFilters(new GlobalExceptionFilter());

        await app.init();
    });

    beforeEach(() => {
        jest.clearAllMocks();

        managementService.getStatus.mockResolvedValue({
        connected: true,
        connection: {
            id: 'connection-test-id',
            provider: 'GARMIN',
            status: 'ACTIVE',
            connectedAt: new Date('2026-12-01T00:00:00.000Z'),
            lastSyncedAt: null,
        },
        latestSync: null,
        });

        managementService.syncActivities.mockResolvedValue({
        syncRunId: 'sync-run-test-id',
        status: 'SUCCEEDED',
        activitiesFetched: 10,
        activitiesCreated: 10,
        activitiesUpdated: 0,
        activitiesInvalid: 0,
        activitiesDuplicates: 0,
        });

        managementService.getSyncRuns.mockResolvedValue({
        data: [
            {
            id: 'sync-run-1',
            status: 'SUCCEEDED',
            activitiesFetched: 10,
            activitiesCreated: 10,
            activitiesUpdated: 0,
            },
        ],
        pagination: {
            page: 1,
            limit: 20,
            total: 1,
            totalPages: 1,
            hasNextPage: false,
            hasPreviousPage: false,
        },
        });
    });

    afterAll(async () => {
        if (app) {
        await app.close();
        }
    });

    describe('GET /api/v1/garmin/status', () => {
        it('should return Garmin connection status in standard envelope', async () => {
        const response = await request(app.getHttpServer())
            .get('/api/v1/garmin/status')
            .expect(200);

        expect(response.body.success).toBe(true);

        expect(response.body.data.connected).toBe(true);
        expect(response.body.data.connection.provider).toBe('GARMIN');

        expect(response.body.meta.timestamp).toBeDefined();
        expect(response.body.meta.requestId).toBeDefined();

        expect(response.headers['x-request-id']).toBeDefined();

        expect(managementService.getStatus).toHaveBeenCalledWith(user.id);
        });
    });

    describe('POST /api/v1/garmin/sync', () => {
        it('should trigger synchronization successfully', async () => {
        const response = await request(app.getHttpServer())
            .post('/api/v1/garmin/sync')
            .expect(200);

        expect(response.body.success).toBe(true);

        expect(response.body.data).toEqual({
            syncRunId: 'sync-run-test-id',
            status: 'SUCCEEDED',
            activitiesFetched: 10,
            activitiesCreated: 10,
            activitiesUpdated: 0,
            activitiesInvalid: 0,
            activitiesDuplicates: 0,
        });

        expect(managementService.syncActivities).toHaveBeenCalledWith(user.id);
        });
    });

    describe('GET /api/v1/garmin/sync-runs', () => {
    it('should return synchronization history with pagination', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/garmin/sync-runs')
        .query({
          page: 1,
          limit: 20,
        })
        .expect(200);

      expect(response.body.success).toBe(true);

      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0].status).toBe('SUCCEEDED');

      expect(response.body.meta.pagination).toEqual({
        page: 1,
        limit: 20,
        total: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      });

      expect(managementService.getSyncRuns).toHaveBeenCalledWith(
        user.id,
        expect.objectContaining({
          page: 1,
          limit: 20,
        }),
      );
    });

    it('should transform pagination query parameters into numbers', async () => {
        await request(app.getHttpServer())
            .get('/api/v1/garmin/sync-runs')
            .query({
            page: '2',
            limit: '10',
            })
            .expect(200);

        expect(managementService.getSyncRuns).toHaveBeenCalledWith(
            user.id,
            expect.objectContaining({
            page: 2,
            limit: 10,
            }),
        );
    });

    it('should reject invalid pagination parameters', async () => {
        const response = await request(app.getHttpServer())
            .get('/api/v1/garmin/sync-runs')
            .query({
            page: 0,
            limit: 20,
            })
            .expect(400);

        expect(response.body.success).toBe(false);
        expect(response.body.error.code).toBe('VALIDATION_ERROR');

        expect(managementService.getSyncRuns).not.toHaveBeenCalled();
    });

    it('should reject pagination limit above 100', async () => {
        const response = await request(app.getHttpServer())
            .get('/api/v1/garmin/sync-runs')
            .query({
            page: 1,
            limit: 101,
            })
            .expect(400);

        expect(response.body.success).toBe(false);
        expect(response.body.error.code).toBe('VALIDATION_ERROR');

        expect(managementService.getSyncRuns).not.toHaveBeenCalled();
    });
  });
});
