import { z } from 'zod';

export const inviteSchema = z.object({
  email: z.string().trim().toLowerCase().email('Email inválido'),
});

export const acceptInvitationSchema = z.object({
  codigo: z.string().trim().min(4, 'Código inválido').max(12),
});

export type InviteInput = z.infer<typeof inviteSchema>;
export type AcceptInvitationInput = z.infer<typeof acceptInvitationSchema>;
