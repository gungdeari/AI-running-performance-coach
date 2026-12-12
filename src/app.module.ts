import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { GarminModule } from './garmin/garmin.module';
import { CoachingModule } from './coaching/coaching.module';
import { GoalsModule } from './goals/goals.module';
import { FeedbackModule } from './feedback/feedback.module';
import { StrengthModule } from './strength/strength.module';
import { AuthModule } from './auth/auth.module';
import { OriginGuard } from './common/guards/origin.guard';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';

@Module({
  imports: [
    PrismaModule,
    GarminModule,
    CoachingModule,
    GoalsModule,
    FeedbackModule,
    StrengthModule,
    AuthModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: OriginGuard,
    },
    {
      provide: APP_FILTER,
      useClass: GlobalExceptionFilter,
    },
  ],
})
export class AppModule {}
