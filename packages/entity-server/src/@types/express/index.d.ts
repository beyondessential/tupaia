import { AccessPolicy } from '@tupaia/access-policy';
import { EntityServerModelRegistry } from '../../types';

declare global {
  namespace Express {
    export interface Request {
      accessPolicy: AccessPolicy;
      models: EntityServerModelRegistry;
      ctx: any;
    }

    export interface Response {
      ctx: any;
    }
  }
}
