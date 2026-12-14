import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';

import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { AuthSessionGuard } from '../auth/auth-session.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CsrfGuard } from '../common/guards/csrf.guard';

import { GarminManagementService } from './garmin-management.service';
import { SyncRunQueryDto } from './dto/sync-run-query.dto';

@ApiTags('Garmin')
@ApiCookieAuth()
@UseGuards(AuthSessionGuard)
@Controller('garmin')
export class GarminController {
  constructor(
    private readonly garminManagementService: GarminManagementService,
  ) {}

  @Get('status')
  @ApiOperation({
    summary: 'Get Garmin connection and synchronization status',
  })
  getStatus(@CurrentUser() user: AuthenticatedUser) {
    return this.garminManagementService.getStatus(user.id);
  }

  @Post('sync')
  @HttpCode(HttpStatus.OK)
  @UseGuards(CsrfGuard)
  @ApiOperation({
    summary: 'Manually synchronize Garmin activities',
  })
  syncActivities(@CurrentUser() user: AuthenticatedUser) {
    return this.garminManagementService.syncActivities(user.id);
  }

  @Get('sync-runs')
  @ApiOperation({
    summary: 'Get paginated Garmin synchronization history',
  })
  getSyncRuns(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: SyncRunQueryDto,
  ) {
    return this.garminManagementService.getSyncRuns(user.id, query);
  }
}
