import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { GarminModule } from './garmin/garmin.module';
import { CoachingModule } from './coaching/coaching.module';
import { GoalsModule } from './goals/goals.module';
import { FeedbackModule } from './feedback/feedback.module';
import { StrengthModule } from './strength/strength.module';
import { AuthModule } from './auth/auth.module';

@Module({
  imports: [PrismaModule, GarminModule, CoachingModule, GoalsModule, FeedbackModule, StrengthModule, AuthModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
