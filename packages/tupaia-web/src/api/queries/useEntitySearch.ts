import { useQuery } from '@tanstack/react-query';
import { useDebounce } from '@tupaia/ui-components';
import type { ProjectCode, Entity } from '../../types';
import { get } from '../api';

export const useEntitySearch = (
  projectCode?: ProjectCode,
  searchString?: string,
  pageSize: number = 5,
) => {
  const debouncedSearch = useDebounce(searchString!, 300);

  return useQuery<Entity[]>(
    ['entity', projectCode, debouncedSearch, pageSize],
    async () => {
      return get(`entitySearch/${projectCode}`, {
        params: { searchString: debouncedSearch, pageSize },
      });
    },
    { enabled: !!projectCode },
  );
};
