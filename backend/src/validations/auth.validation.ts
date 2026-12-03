import { z } from 'zod';

export const registerSchema = z.object({
  nombre: z.string().trim().min(1, 'El nombre es obligatorio').max(120),
  email: z.string().trim().toLowerCase().email('Email inválido'),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres').max(100),
  householdName: z.string().trim().min(1).max(120).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Email inválido'),
  password: z.string().min(1, 'La contraseña es obligatoria'),
});

/** Login con Google: el ID token que devolvió Google a la app. */
export const googleSchema = z.object({
  idToken: z.string().min(10, 'Token de Google inválido'),
});

export type GoogleInput = z.infer<typeof googleSchema>;

export const refreshSchema = z.object({
  refreshToken: z.string().min(10, 'Refresh token inválido'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RefreshInput = z.infer<typeof refreshSchema>;

/** Edición del perfil. Todos los campos son opcionales (se manda lo que cambió). */
export const updateMeSchema = z.object({
  nombre: z.string().trim().min(1).max(120).optional(),
  apellido: z.string().trim().max(120).nullable().optional(),
  telefono: z.string().trim().max(40).nullable().optional(),
  email: z.string().trim().toLowerCase().email('Email inválido').optional(),
});

export type UpdateMeInput = z.infer<typeof updateMeSchema>;

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email('Email inválido'),
});

export const resetPasswordSchema = z.object({
  codigo: z.string().trim().min(4, 'Código inválido').max(12),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres').max(100),
});

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

/**
 * Borrar la cuenta pide confirmar la identidad: es irreversible. Con la
 * contraseña, o, en cuentas de Google sin contraseña, volviendo a entrar con
 * Google (un ID token recién emitido).
 */
export const deleteAccountSchema = z
  .object({
    password: z.string().min(1).optional(),
    googleIdToken: z.string().min(10).optional(),
  })
  .refine((d) => d.password || d.googleIdToken, {
    message: 'Ingresá tu contraseña para confirmar',
    path: ['password'],
  });

export type DeleteAccountInput = z.infer<typeof deleteAccountSchema>;
