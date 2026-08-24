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

/** Invitaciones que me llegaron a mí y siguen vigentes. */
export function useMyInvitations() {
  return useQuery({
    queryKey: queryKeys.myInvitations,
    queryFn: authApi.myInvitations,
  });
}

export function useInvite() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { email: string; nombre?: string | null }) =>
      authApi.invite(input.email, input.nombre),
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

/**
 * Sacar a alguien del hogar.
 *
 * Invalida todo el cache y no solo el hogar: quien queda adentro sigue viendo
 * lo mismo, pero conviene refrescar por si esa persona había cargado cosas.
 */
export function useRemoveMember() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (memberId: number) => authApi.removeMember(memberId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.household });
      void queryClient.invalidateQueries({ queryKey: queryKeys.invitations });
    },
  });
}

export function usePreviewInvitation(codigo: string | null) {
  return useQuery({
    queryKey: [...queryKeys.invitations, 'preview', codigo],
    queryFn: () => authApi.previewInvitation(codigo!),
    enabled: !!codigo,
    retry: false,
  });
}

/**
 * Aceptar una invitación cambia el hogar entero: despensa, lista, recetas,
 * ubicaciones. Por eso se limpia **todo** el cache en vez de invalidar de a
 * una: cualquier dato que quede del hogar anterior está de más.
 */
export function useAcceptInvitation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (codigo: string) => authApi.acceptInvitation(codigo),
    onSuccess: () => queryClient.clear(),
  });
}

export function useRejectInvitation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (codigo: string) => authApi.rejectInvitation(codigo),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.myInvitations });
    },
  });
}
