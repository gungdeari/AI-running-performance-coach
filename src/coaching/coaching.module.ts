import { Module } from '@nestjs/common';

import { PrismaModule } from '../prisma/prisma.module';
import { GoalsModule } from '../goals/goals.module';

import { CoachingContextService } from './coaching-context.service';

@Module({
  imports: [PrismaModule, GoalsModule],
  providers: [CoachingContextService],
  exports: [CoachingContextService],
})
export class CoachingModule {}
