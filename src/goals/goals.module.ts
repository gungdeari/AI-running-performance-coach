import { Module } from '@nestjs/common';

import { PrismaModule } from '../prisma/prisma.module';

import { TrainingGoalsService } from './training-goals.service';

@Module({
  imports: [PrismaModule],
  providers: [TrainingGoalsService],
  exports: [TrainingGoalsService],
})
export class GoalsModule {}
