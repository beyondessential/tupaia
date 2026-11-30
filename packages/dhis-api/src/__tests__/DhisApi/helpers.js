import { vi } from 'vitest';
import { createMockInstance } from '@tupaia/test-utilities';
import { DhisFetcher } from '@tupaia/dhis-api/src/DhisFetcher';
import { DhisApi } from '../../DhisApi';

export const createDhisApi = ({ fetch } = {}) => {
  const dhisApi = new DhisApi();
  dhisApi.fetcher = createMockInstance(DhisFetcher, {
    fetch: fetch || vi.fn(async input => input),
  });

  return dhisApi;
};
