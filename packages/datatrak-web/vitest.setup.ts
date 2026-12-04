import { createElement } from 'react';
import { beforeEach, vi } from 'vitest';

const mockModels = vi.hoisted(() => ({
  localSystemFact: {
    get: vi.fn().mockResolvedValue('test-device-id'),
    set: vi.fn().mockResolvedValue(undefined),
    addProjectForSync: vi.fn(),
  },
  user: {
    findOne: vi.fn().mockResolvedValue({
      id: 'user-123',
      email: 'test@example.com',
    }),
    create: vi.fn(),
    update: vi.fn(),
  },
  closeDatabaseConnections: vi.fn(),
}));

vi.mock('@tupaia/database', () => ({
  migrate: vi.fn(),
  ModelRegistry: vi.fn().mockImplementation(function () {
    return {};
  }),
}));

vi.mock('./src/database/createDatabase', () => ({
  createDatabase: vi.fn().mockImplementation(() => ({
    models: {
      localSystemFact: {
        get: vi.fn().mockImplementation(arg => {
          if (arg === 'deviceId') {
            return 'test-device-id';
          }
          return undefined;
        }),
        addProjectForSync: vi.fn(),
      },
      user: {
        findOne: vi.fn().mockResolvedValue({
          id: 'user-123',
          email: 'test@example.com',
        }),
        create: vi.fn(),
        update: vi.fn(),
      },
    },
  })),
}));

const currentUserContext = vi.hoisted(() => ({
  actual: undefined as typeof import('./src/api/CurrentUserContext') | undefined,
  loaded: undefined as Promise<void> | undefined,
}));

vi.mock('./src/api/CurrentUserContext', importOriginal => {
  // Not awaited: modules that `CurrentUserContext` imports import it back, so awaiting the original
  // here would deadlock. Each test waits for it instead (below).
  currentUserContext.loaded = importOriginal<typeof import('./src/api/CurrentUserContext')>().then(
    actual => {
      currentUserContext.actual = actual;
    },
  );

  return {
    CurrentUserContextProvider: props =>
      createElement(currentUserContext.actual!.CurrentUserContextProvider, props),
    useCurrentUserContext: vi.fn(() => ({
      ...currentUserContext.actual!.useCurrentUserContext(), // Get the actual return value
      accessPolicy: {
        allowsSome: vi.fn().mockReturnValue(true),
      }, // Override just this property
    })),
  };
});

beforeEach(async () => {
  await currentUserContext.loaded;
});

// TODO: Set up database for testing later
vi.mock('./src/api/DatabaseContext', async () => {
  const React = await import('react');

  return {
    DatabaseContext: React.createContext({
      models: mockModels,
    }),
    DatabaseProvider: ({ children }) => children,
    useDatabaseContext: () => ({
      models: mockModels,
    }),
  };
});

vi.mock('./src/api/SyncContext', async () => {
  const React = await import('react');

  const clientSyncManager = {
    triggerSync: vi.fn(),
    updatePermissionsChanged: vi.fn(),
  };

  return {
    SyncContext: React.createContext({ clientSyncManager }),
    SyncProvider: ({ children }) => children,
    useSyncContext: () => ({ clientSyncManager }),
  };
});
