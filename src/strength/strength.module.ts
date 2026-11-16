import { Module } from '@nestjs/common';

import { PrismaModule } from '../prisma/prisma.module';

import { StrengthExerciseService } from './strength-exercise.service';
import { StrengthPreferenceService } from './strength-preference.service';

@Module({
    imports: [PrismaModule],
    providers: [
        StrengthExerciseService,
        StrengthPreferenceService,
    ],
    exports: [
        StrengthExerciseService,
        StrengthPreferenceService,
    ],
})
export class StrengthModule {}