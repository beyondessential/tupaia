import { TupaiaApiClient } from '@tupaia/api-client';
import { LesmisSessionRecord } from '../../models';

declare global {
  namespace Express {
    export interface Request {
      session?: LesmisSessionRecord;
      ctx: {
        services: TupaiaApiClient;
      };
    }

    export interface Response {
      ctx: {
        services: TupaiaApiClient;
      };
      translate: (...args: any[]) => any;
    }
  }
}
