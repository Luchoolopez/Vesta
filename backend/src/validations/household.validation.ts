import { z } from 'zod';

export const inviteSchema = z.object({
  email: z.string().trim().toLowerCase().email('Email inválido'),
  /** Cómo mostrarla en la lista de pendientes ("Tío Andrés"). */
  nombre: z.string().trim().max(120).nullable().optional(),
});

export const acceptInvitationSchema = z.object({
  codigo: z.string().trim().min(4, 'Código inválido').max(12),
});

export type InviteInput = z.infer<typeof inviteSchema>;
export type AcceptInvitationInput = z.infer<typeof acceptInvitationSchema>;

export const codigoSchema = z.object({
  codigo: z.string().trim().min(4, 'Código inválido').max(12),
});

export type CodigoInput = z.infer<typeof codigoSchema>;
