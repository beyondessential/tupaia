import { useMutation, useQueryClient } from '@tanstack/react-query';
import { post } from '../../VizBuilderApp/api';

export const useOneTimeLogin = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async token =>
      await post('login/oneTimeLogin', {
        data: { token },
      }),
    onSuccess: () => void queryClient.invalidateQueries(),
  });
};
