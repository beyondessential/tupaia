import type { Request, Response, NextFunction } from 'express';

import { ForwardingAuthHandler } from '@tupaia/api-client';
import { TupaiaDatabase } from '@tupaia/database';
import { MicroServiceApiBuilder, handleWith } from '@tupaia/server-boilerplate';

import { versionCompatibility } from '../middleware/versionCompatibility';
import type { CentralSyncManager } from '../sync';
import { type SyncStartSessionRequest, SyncStartSessionRoute } from '../routes/SyncStartSessionRoute';
import { type SyncReadyRequest, SyncReadyRoute } from '../routes/SyncReadyRoute';
import { type SyncPullReadyRequest, SyncPullReadyRoute } from '../routes/SyncPullReadyRoute';
import { type SyncMetadataRequest, SyncMetadataRoute } from '../routes/SyncMetadataRoute';
import { type SyncInitiatePullRequest, SyncInitiatePullRoute } from '../routes/SyncInitiatePullRoute';
import { type SyncPullMetadataRequest, SyncPullMetadataRoute } from '../routes/SyncPullMetadataRoute';
import { type SyncPullRequest, SyncPullRoute } from '../routes/SyncPullRoute';
import { type SyncEndSessionRequest, SyncEndSessionRoute } from '../routes/SyncEndSessionRoute';
import { type SyncPushRequest, SyncPushRoute } from '../routes/SyncPushRoute';
import { type SyncPushStatusRequest, SyncPushStatusRoute } from '../routes/SyncPushStatusRoute';
import { type SyncPushCompleteRequest, SyncPushCompleteRoute } from '../routes/SyncPushCompleteRoute';

export const addCentralSyncManagerToContext =
  (centralSyncManager: CentralSyncManager) =>
  (req: Request, _res: Response, next: NextFunction) => {
    req.ctx.centralSyncManager = centralSyncManager;
    next();
  };

/**
 * Set up express server with middleware,
 */
export function createApp(database = new TupaiaDatabase(), syncManager: CentralSyncManager) {
  const app = new MicroServiceApiBuilder(database, 'sync')
    .attachApiClientToContext({
      authHandlerProvider: (req: Request) => new ForwardingAuthHandler(req.headers.authorization),
    })
    .useMiddleware(addCentralSyncManagerToContext(syncManager))
    .useBasicBearerAuth()
    .useMiddleware(versionCompatibility) // Blocks '/test' route from MicroServiceApiBuilder.build()
    .post<SyncStartSessionRequest>('sync', handleWith(SyncStartSessionRoute))
    .get<SyncReadyRequest>('sync/:sessionId/status', handleWith(SyncReadyRoute))
    .get<SyncMetadataRequest>('sync/:sessionId/metadata', handleWith(SyncMetadataRoute))
    .post<SyncInitiatePullRequest>('sync/:sessionId/pull', handleWith(SyncInitiatePullRoute))
    .get<SyncPullReadyRequest>('sync/:sessionId/pull/status', handleWith(SyncPullReadyRoute))
    .get<SyncPullMetadataRequest>(
      'sync/:sessionId/pull/metadata',
      handleWith(SyncPullMetadataRoute),
    )
    .get<SyncPullRequest>('sync/:sessionId/pull', handleWith(SyncPullRoute))
    .post<SyncPushRequest>('sync/:sessionId/push', handleWith(SyncPushRoute))
    .put<SyncPushCompleteRequest>(
      'sync/:sessionId/push/complete',
      handleWith(SyncPushCompleteRoute),
    )
    .get<SyncPushStatusRequest>('sync/:sessionId/push/status', handleWith(SyncPushStatusRoute))
    .delete<SyncEndSessionRequest>('sync/:sessionId', handleWith(SyncEndSessionRoute))

    .build();

  return app;
}
