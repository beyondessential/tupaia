import { useQuery, type UseQueryOptions } from '@tanstack/react-query';
import type { TupaiaWebDashboardsRequest } from '@tupaia/types';
import type { EntityCode, ProjectCode } from '../../types';
import { get } from '../api';

// Returns all dashboards for a project and entity, and also the active dashboard
export const useDashboards = (
  projectCode?: ProjectCode,
  entityCode?: EntityCode,
  useQueryOptions?: UseQueryOptions<TupaiaWebDashboardsRequest.ResBody>,
) => {
  return useQuery<TupaiaWebDashboardsRequest.ResBody>(
    ['dashboards', projectCode, entityCode],
    () => get(`dashboards/${projectCode}/${entityCode}`),
    {
      ...useQueryOptions,
      enabled: !!projectCode && !!entityCode && (useQueryOptions?.enabled ?? true),
      keepPreviousData: false,
    },
  );
};
