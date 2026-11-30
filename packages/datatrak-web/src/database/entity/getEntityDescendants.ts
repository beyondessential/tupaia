// TODO: Some of these are duplicated from datatrak-web-server with tweaks suitable for datatrak-web,
// Eventually we are going to remove the route from datatrak-web-server
// and use this function only. So keeping it here for now.
import { clone } from 'es-toolkit';
import { omitBy } from 'es-toolkit/compat';

import type { AccessPolicy } from '@tupaia/access-policy';
import { extractEntityFilterFromObject, type ProjectRecord } from '@tupaia/tsmodels';
import { assertIsNotNullish, camelcaseKeys, isNotNullish, isNullish } from '@tupaia/tsutils';
import type { Entity, Project } from '@tupaia/types';
import { snakeKeys } from '@tupaia/utils';
import type { CurrentUser } from '../../api';
import type { DatatrakWebModelRegistry } from '../../types';
import { formatEntitiesForResponse, type ExtendedEntityFieldName } from '../../utils';
import { isExtendedField } from '../../utils/extendedFieldFunctions';
import type { AugmentedEntityRecord } from '../../utils/formatEntity';

const DEFAULT_FIELDS = [
  'id',
  'parent_name',
  'code',
  'name',
  'type',
] as const satisfies ExtendedEntityFieldName[];

const DEFAULT_PAGE_SIZE = 100;

interface SearchResult {
  name: Entity['name'];
  parent?: {
    name: Entity['name'];
  };
}

export type GetEntityDescendantsParams = {
  filter?: {
    countryCode?: Entity['code'];
    grandparentId?: Entity['id'];
    parentId?: Entity['id'];
    type?: Entity['type'];
  } & Record<string, unknown>;
  fields?: ExtendedEntityFieldName[];
  pageSize?: number;
  searchString?: string;
};

export function sortSearchResults<T extends SearchResult = SearchResult>(
  query: string,
  results: T[],
): T[] {
  const q = query.normalize().toUpperCase();

  return results.sort((a, b) => {
    const aName = a.name.normalize().toUpperCase();
    const bName = b.name.normalize().toUpperCase();

    const aMatchesStrongly = aName.startsWith(q);
    const bMatchesStrongly = bName.startsWith(q);
    if (aMatchesStrongly && bMatchesStrongly) return 0;
    if (aMatchesStrongly && !bMatchesStrongly) return -1;
    if (!aMatchesStrongly && bMatchesStrongly) return 1;

    const aMatchesWeakly =
      aName.includes(q) || a.parent?.name.normalize().toUpperCase().startsWith(q);
    const bMatchesWeakly =
      bName.includes(q) || b.parent?.name.normalize().toUpperCase().startsWith(q);
    if (aMatchesWeakly && !bMatchesWeakly) return -1;
    if (!aMatchesWeakly && bMatchesWeakly) return 1;

    return 0;
  });
}

const getAllowedCountries = async (
  models: DatatrakWebModelRegistry,
  rootEntityId: Entity['id'],
  project: ProjectRecord,
  isPublic: boolean,
  accessPolicy: AccessPolicy,
): Promise<Entity['code'][]> => {
  const rootEntity = await models.entity.findByIdOrThrow(rootEntityId);

  if (!project.entity_hierarchy_id) {
    throw new Error('Project entity hierarchy ID is not set');
  }

  const countryEntities = await rootEntity.getChildrenFromParentChildRelation(
    project.entity_hierarchy_id,
  );
  const childCodes = countryEntities.map(child => child.country_code).filter(isNotNullish);
  let allowedCountries = [...new Set(childCodes)];

  if (!isPublic) {
    const { permission_groups: projectPermissionGroups } = await models.project.findOneOrThrow(
      { code: project.code },
      { columns: ['permission_groups'] },
    );

    // Fetch all country codes we have any of the project permission groups access to
    const projectAccessibleCountries = new Set<Entity['code']>(
      projectPermissionGroups.flatMap(pg => accessPolicy.getEntitiesAllowed(pg)),
    );
    allowedCountries = allowedCountries.filter(c => projectAccessibleCountries.has(c));
  }

  return allowedCountries;
};

const buildEntityFilter = (params: GetEntityDescendantsParams) => {
  const { filter, searchString } = params;

  if (!filter) {
    return null;
  }

  const { countryCode, type, parentId, grandparentId, ...restOfFilter } = filter;

  const entityFilter = {
    country_code: countryCode,
    type,
    name: searchString
      ? {
          comparator: '=@',
          comparisonValue: searchString,
        }
      : undefined,
    ...restOfFilter,
  };

  // Wrapped (not passed directly) so the value type is inferred from the object, not from
  // isNullish’s `unknown` parameter
  return omitBy(snakeKeys(entityFilter), value => isNullish(value));
};

export const getEntityDescendants = async ({
  models,
  projectCode,
  params = {},
  user,
  accessPolicy,
}: {
  models: DatatrakWebModelRegistry;
  projectCode?: Project['code'];
  params?: GetEntityDescendantsParams;
  user: CurrentUser;
  accessPolicy: AccessPolicy;
}) => {
  assertIsNotNullish(
    projectCode,
    `useProjectEntities query function called with ${projectCode} projectCode`,
  );

  const { filter, searchString, fields = DEFAULT_FIELDS, pageSize = DEFAULT_PAGE_SIZE } = params;
  const { countryCode, grandparentId, parentId, type } = filter ?? {};

  const entityFilter = buildEntityFilter(params);

  const formattedEntities = await models.wrapInReadOnlyTransaction(async transactingModels => {
    const project = await transactingModels.project.findOneOrThrow({ code: projectCode });

    // This should never happen, but just in case
    if (!project.entity_hierarchy_id) throw new Error('Project entity hierarchy ID is not set');

    const rootEntityId = parentId || grandparentId || project.entity_id;
    if (!rootEntityId) throw new Error('No valid rootEntity found');

    const allowedCountries = await getAllowedCountries(
      transactingModels,
      rootEntityId,
      project,
      false,
      accessPolicy,
    );

    const dbEntityFilter = extractEntityFilterFromObject(allowedCountries, entityFilter);
    if (parentId) {
      // If parentId is provided, we just want to get the children of that entity
      dbEntityFilter.generational_distance = 1;
    } else if (grandparentId) {
      // If grandparentId is provided, we just want to get the grandchildren of that entity
      dbEntityFilter.generational_distance = 2;
    }

    const entities: AugmentedEntityRecord[] =
      await transactingModels.entity.getDescendantsFromParentChildRelation(
        project.entity_hierarchy_id,
        [rootEntityId],
        {
          filter: dbEntityFilter,
          fields: fields.filter(field => !isExtendedField(field)),
          pageSize,
        },
      );

    const getRecentEntities = async () => {
      const recentEntityIds =
        user.isLoggedIn && // Recent entities irrelevant for public surveys
        user.id && // Redundant (implied by isLoggedIn), for type inference
        countryCode &&
        type
          ? new Set(await transactingModels.user.getRecentEntityIds(user.id, countryCode, type))
          : new Set();

      const recentEntities: AugmentedEntityRecord[] = [];
      for (const entity of entities) {
        if (!recentEntityIds.has(entity.id)) continue;
        // clone() (not { ...entity }) so copy is still an EntityRecord instance
        const augmented = clone(entity);
        augmented.is_recent = true;
        recentEntities.push(augmented);
      }

      return recentEntities;
    };

    const sortedEntities = searchString
      ? sortSearchResults(searchString, entities)
      : [
          ...(await getRecentEntities()),
          ...entities.sort((a, b) => a.name?.localeCompare(b.name) ?? 0), // SQL projection may exclude `name` attribute
        ];

    return await formatEntitiesForResponse(
      { hierarchyId: project.entity_hierarchy_id },
      sortedEntities,
      [...fields, 'is_recent'],
    );
  });

  return camelcaseKeys(formattedEntities, { deep: true });
};
