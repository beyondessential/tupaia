import type { Request, Response, NextFunction } from 'express';
import { AuthConnection, type AuthResponse } from '../auth';
import { Route } from '../../routes';
import type { EmptyObject } from '../../types';
import type { RequestResetPasswordCredentials } from '../types';

export interface RequestResetPasswordRequest
  extends Request<EmptyObject, AuthResponse, RequestResetPasswordCredentials> {}

export class RequestResetPasswordRoute extends Route<RequestResetPasswordRequest> {
  private authConnection: AuthConnection;

  public constructor(req: RequestResetPasswordRequest, res: Response, next: NextFunction) {
    super(req, res, next);

    this.authConnection = new AuthConnection();
  }

  public async buildResponse() {
    const credentials = this.req.body;

    return this.authConnection.requestResetPassword(credentials);
  }
}
