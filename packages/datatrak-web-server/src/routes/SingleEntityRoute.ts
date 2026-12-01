import type { Request } from 'express';
import { Route } from '@tupaia/server-boilerplate';
import type { WebServerEntityRequest } from '@tupaia/types';
import { NotFoundError } from '@tupaia/utils';

export type SingleEntityRequest = Request<
  WebServerEntityRequest.Params,
  WebServerEntityRequest.ResBody,
  WebServerEntityRequest.ReqBody,
  WebServerEntityRequest.ReqQuery
>;

export class SingleEntityRoute extends Route<SingleEntityRequest> {
  public async buildResponse() {
    const { params, query, models } = this.req;
    const { entityCode } = params;
    const { projectId } = query;
    const entity = await models.entity.findOneByCodeInProject(
      entityCode,
      projectId ?? null,
      {},
      { columns: ['id', 'type', 'name', 'code', 'parent_id', 'attributes'] },
    );

    if (!entity) {
      throw new NotFoundError(`No entity exists with code ${entityCode}`);
    }

    const { id, type, name, code, parent_id: parentId, attributes } = entity;
    return { id, name, type, code, parentId, attributes } as WebServerEntityRequest.ResBody;
  }
}
