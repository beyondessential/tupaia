import type { Request } from 'express';

import { Route } from '@tupaia/server-boilerplate';
import type { DataTableParameter } from '../dataTableService';

export type ParametersRequest = Request<
  { dataTableCode: string },
  { parameters: DataTableParameter[] },
  Record<string, unknown>,
  Record<string, unknown>
>;

export class ParametersRoute extends Route<ParametersRequest> {
  public async buildResponse() {
    return { parameters: this.req.ctx.dataTableService.getParameters() };
  }
}
