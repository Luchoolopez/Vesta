import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as authApi from '@/api/auth.api';
import { queryKeys } from '@/api/queryKeys';

/** Invitaciones pendientes del hogar. */
export function useInvitations() {
  return useQuery({
    queryKey: queryKeys.invitations,
    queryFn: authApi.getInvitations,
  });
}

export function useInvite() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (email: string) => authApi.invite(email),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.invitations });
    },
  });
}

export function useCancelInvitation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => authApi.cancelInvitation(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.invitations });
    },
  });
}
