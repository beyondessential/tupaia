import { AccessPolicy } from '@tupaia/access-policy';
import { ReportServerModelRegistry, RequestContext } from '../../types';

declare global {
  namespace Express {
    export interface Request {
      accessPolicy: AccessPolicy;
      models: ReportServerModelRegistry;
      ctx: RequestContext;
    }

    export interface Response {
      ctx: RequestContext;
    }
  }
}
