import { vi } from 'vitest';
import { createMockInstance } from '@tupaia/test-utilities';
import { createModelsStub as baseCreateModelsStub } from '@tupaia/database';
import { TupaiaDataApi } from '@tupaia/data-api';
import type { Analytic, Event } from '../../../types';
import { DATA_ELEMENT_METADATA } from './TupaiaService.fixtures';

export const createModelsStub = () => {
  return baseCreateModelsStub({
    dataSource: {
      records: [],
      extraMethods: {
        getTypes: () => ({ DATA_ELEMENT: 'dataElement', DATA_GROUP: 'dataGroup' }),
      },
    },
  });
};

export const createTupaiaDataApiStub = ({
  fetchAnalyticsResponse,
  fetchEventsResponse,
}: {
  fetchAnalyticsResponse: { analytics: Analytic[] };
  fetchEventsResponse: Event[];
}): TupaiaDataApi =>
  createMockInstance(TupaiaDataApi, {
    fetchAnalytics: vi.fn().mockResolvedValue(fetchAnalyticsResponse),
    fetchEvents: vi.fn().mockResolvedValue(fetchEventsResponse),
    fetchDataElements: vi
      .fn()
      .mockImplementation(async (dataElementCodes: (keyof typeof DATA_ELEMENT_METADATA)[]) =>
        dataElementCodes.map(code => DATA_ELEMENT_METADATA[code]).filter(de => de),
      ),
  });
