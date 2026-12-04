import { useQuery } from '@tanstack/react-query';
import type { ProjectCountryAccessListRequest } from '@tupaia/types';
import type { ProjectCode } from '../../types';
import { get } from '../api';

export const useProjectCountryAccessList = (projectCode: ProjectCode) => {
  return useQuery<ProjectCountryAccessListRequest.ResBody>(
    ['me/countries', projectCode],
    async () =>
      await get('me/countries', {
        params: { projectCode },
      }),
    {
      placeholderData: [],
      enabled: !!projectCode,
    },
  );
};
