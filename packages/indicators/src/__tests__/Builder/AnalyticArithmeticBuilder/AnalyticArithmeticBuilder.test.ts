import { describe, vi } from 'vitest';
import type { Indicator } from '../../../types';
import { testBuildAnalytics } from './testBuildAnalytics';
import { testConfigValidation } from './testValidateConfig';

vi.mock('../../../Builder/createBuilder', () => ({
  createBuilder: vi.fn().mockImplementation((indicator: Indicator) => ({
    getElementCodes: () => indicator.config.elementCodes,
  })),
}));

describe('ArithmeticBuilder', () => {
  describe('validateConfig()', testConfigValidation);

  describe('buildAnalytics()', testBuildAnalytics);
});
