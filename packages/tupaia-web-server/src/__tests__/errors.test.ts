// import type { TestableServer } from '@tupaia/server-boilerplate';
import { describe, it, vi } from 'vitest';
import { PermissionsError } from '@tupaia/utils';

vi.mock('@tupaia/api-client', async importOriginal => {
  const { MockTupaiaApiClient } = await importOriginal<typeof import('@tupaia/api-client')>();
  return {
    TupaiaApiClient: vi.fn().mockImplementation(function () {
      return new MockTupaiaApiClient({
        entity: {
          getEntity: vi.fn(() => {
            throw new PermissionsError('Permission denied');
          }),
        },
      } as unknown as ConstructorParameters<typeof MockTupaiaApiClient>[0]);
    }),
  };
});

describe('Error responses', () => {
  // Placeholder until below is revived. (Vitest fails files with no tests.)
  it.todo('Returns the original error from the backing server');

  // let app: TestableServer;
  //
  // beforeAll(async () => {
  //   app = await setupTestApp();
  // });
  //
  // describe('Microservice errors', () => {
  //   it.skip('Returns the original error from the backing server', async () => {
  //     const response = await app.get('entity/redblue/CINNABAR');
  //
  //     // Forbidden error
  //     expect(response.statusCode).toEqual(403);
  //     expect(response.body).toEqual({ error: 'Permission denied' });
  //   });
  // });
});
