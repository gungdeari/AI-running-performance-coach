import { Test, TestingModule } from '@nestjs/testing';

import { StrengthModule } from './strength.module';
import { StrengthExerciseService } from './strength-exercise.service';
import { StrengthPreferenceService } from './strength-preference.service';

describe('StrengthModule', () => {
    let module: TestingModule;

    beforeEach(async () => {
        module = await Test.createTestingModule({
            imports: [StrengthModule],
        })
            .overrideProvider(StrengthExerciseService)
            .useValue({})
            .overrideProvider(StrengthPreferenceService)
            .useValue({})
            .compile();
    });

    afterEach(async () => {
        await module.close();
    });

    it('should be defined', () => {
        expect(module).toBeDefined();
    });

    it('should provide StrengthExerciseService', () => {
        expect(
            module.get(StrengthExerciseService),
        ).toBeDefined();
    });

    it('should provide StrengthPreferenceService', () => {
        expect(
            module.get(StrengthPreferenceService),
        ).toBeDefined();
    });
});