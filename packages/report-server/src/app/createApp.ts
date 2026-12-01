import { MicroServiceApiBuilder, handleWith } from '@tupaia/server-boilerplate';
import { TupaiaDatabase } from '@tupaia/database';
import { ForwardingAuthHandler } from '@tupaia/api-client';
import {
  type FetchReportRequest,
  FetchReportRoute,
  FetchTransformSchemaRoute,
  type TestReportRequest,
  TestReportRoute,
} from '../routes';
import type { FetchTransformSchemaRequest } from '../routes/FetchTransformSchemaRoute';

/**
 * Set up express server
 */
export async function createApp(db = new TupaiaDatabase()) {
  const builder = new MicroServiceApiBuilder(db, 'report')
    .useBasicBearerAuth()
    .attachApiClientToContext({
      authHandlerProvider: req => new ForwardingAuthHandler(req.headers.authorization),
    })
    .get<FetchReportRequest>('fetchReport/:reportCode', handleWith(FetchReportRoute))
    .get<FetchTransformSchemaRequest>(
      'fetchTransformSchemas',
      handleWith(FetchTransformSchemaRoute),
    )
    .post<FetchReportRequest>('fetchReport/:reportCode', handleWith(FetchReportRoute))
    .post<TestReportRequest>('testReport', handleWith(TestReportRoute));
  const app = builder.build();

  return app;
}
