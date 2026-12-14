import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { GarminAuthService } from './garmin-auth.service';
import { GarminApiClient } from './garmin-api.client';
import { GarminPaginationService } from './garmin-pagination.service';
import { ActivityPersistenceService } from './activity-persistence.service';
import { GarminSyncService } from './garmin-sync.service';
import { GarminController } from './garmin.controller';
import { GarminManagementService } from './garmin-management.service';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [GarminController],
  providers: [
    GarminAuthService,
    GarminApiClient,
    GarminPaginationService,
    ActivityPersistenceService,
    GarminSyncService,
    GarminManagementService,
  ],
  exports: [
    GarminAuthService,
    GarminApiClient,
    GarminPaginationService,
    ActivityPersistenceService,
    GarminSyncService,
    GarminManagementService,
  ],
})
export class GarminModule {}
