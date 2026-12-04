import type { Request, Response, NextFunction } from 'express';
import { AccessPolicy } from '@tupaia/access-policy';
import { AuthConnection, type AuthResponse } from '../auth';
import { Route } from '../../routes';
import type { EmptyObject } from '../../types';
import type { OneTimeCredentials } from '../types';

export interface OneTimeLoginRequest
  extends Request<EmptyObject, AuthResponse, OneTimeCredentials> {
  ctx: {
    verifyLogin?: (accessPolicy: AccessPolicy) => void;
    apiName?: string;
  };
}

export class OneTimeLoginRoute extends Route<OneTimeLoginRequest> {
  private authConnection: AuthConnection;

  public constructor(req: OneTimeLoginRequest, res: Response, next: NextFunction) {
    super(req, res, next);

    this.authConnection = new AuthConnection();
  }

  public async buildResponse() {
    const { apiName } = this.req.ctx;
    const credentials = this.req.body;

    const response = await this.authConnection.oneTimeLogin(credentials, apiName);

    if (this.req.ctx.verifyLogin) {
      this.req.ctx.verifyLogin(new AccessPolicy(response.accessPolicy));
    }

    const session = await this.req.sessionModel.createSession(response);
    const { id, email } = session;

    this.req.session = session;
    this.req.sessionCookie = { id, email };

    return { user: response.user };
  }
}
