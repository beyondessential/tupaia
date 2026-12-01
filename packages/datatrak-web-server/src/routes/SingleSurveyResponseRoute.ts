import camelcaseKeys from 'camelcase-keys';
import type { Request } from 'express';

import type { AccessPolicy } from '@tupaia/access-policy';
import { BES_ADMIN_PERMISSION_GROUP, SURVEY_RESPONSE_DEFAULT_FIELDS } from '@tupaia/constants';
import { SurveyResponseModel } from '@tupaia/database';
import { Route } from '@tupaia/server-boilerplate';
import type { DatatrakWebSingleSurveyResponseRequest } from '@tupaia/types';
import { PermissionsError } from '@tupaia/utils';

import type { DatatrakWebServerModelRegistry } from '../types';

export interface SingleSurveyResponseRequest
  extends Request<
    DatatrakWebSingleSurveyResponseRequest.Params,
    DatatrakWebSingleSurveyResponseRequest.ResBody,
    DatatrakWebSingleSurveyResponseRequest.ReqBody,
    DatatrakWebSingleSurveyResponseRequest.ReqQuery
  > {}

const ANSWER_COLUMNS = ['text', 'question_id', 'type'] as const;

const assertCanViewSurveyResponse = (
  accessPolicy: AccessPolicy,
  countryCode: string,
  surveyPermissionGroupName: string,
) => {
  const isBESAdmin = accessPolicy.allowsSome(undefined, BES_ADMIN_PERMISSION_GROUP);
  if (isBESAdmin) {
    return true;
  }

  // The user must have access to the country with the survey permission group
  const hasAccessToCountry = accessPolicy.allows(countryCode, surveyPermissionGroupName);
  if (!hasAccessToCountry) {
    throw new PermissionsError('You do not have access to view this survey response');
  }

  return true;
};

export class SingleSurveyResponseRoute extends Route<SingleSurveyResponseRequest> {
  public async buildResponse() {
    const { ctx, params, query, accessPolicy, models } = this.req;
    const { id: responseId } = params;

    const { fields = SURVEY_RESPONSE_DEFAULT_FIELDS } = query;

    const currentUser = await ctx.services.central.getUser();
    const { id } = currentUser;

    const surveyResponse = await ctx.services.central.fetchResources(
      `surveyResponses/${responseId}`,
      { columns: fields },
    );

    if (!surveyResponse) {
      throw new Error(`Survey response with id ${responseId} not found`);
    }

    const {
      user_id: userId,
      'country.code': countryCode,
      'survey.permission_group_id': surveyPermissionGroupId,
      'survey.project_id': projectId,
      ...response
    } = surveyResponse;

    const answerList = await ctx.services.central.fetchResources('answers', {
      filter: { survey_response_id: surveyResponse.id },
      columns: ANSWER_COLUMNS,
      pageSize: 'ALL',
    });

    return await models.wrapInReadOnlyTransaction(async transactingModels => {
      // If the user is not the owner of the survey response, they should not be able to view the
      // survey response unless they are a BES admin or have access to the Admin Panel
      if (userId !== id) {
        // TODO: Fix ModelRegistry and subclass types; and remove ugly casts
        const permissionGroup = await (
          transactingModels as unknown as DatatrakWebServerModelRegistry
        ).permissionGroup.findById(surveyPermissionGroupId);
        if (!permissionGroup) {
          throw new Error('Permission group for survey not found');
        }
        assertCanViewSurveyResponse(accessPolicy, countryCode, permissionGroup.name);
      }

      const [entityParentName, answers] = await Promise.all([
        (transactingModels as unknown as DatatrakWebServerModelRegistry).entity.getParentEntityName(
          projectId,
          response['entity.id'],
        ),
        SurveyResponseModel.formatAnswersForClient(transactingModels, answerList),
      ]);

      // Don't return the answers in camel case because the keys are question IDs which we want in lowercase
      return camelcaseKeys({ ...response, countryCode, entityParentName, userId, answers });
    });
  }
}
