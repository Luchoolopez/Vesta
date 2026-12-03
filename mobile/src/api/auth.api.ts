import { api, type Tokens } from './client';

export interface User {
  id: number;
  nombre: string;
  apellido: string | null;
  telefono: string | null;
  avatarUrl: string | null;
  email: string;
  /** Cuándo aceptó la política de privacidad (ISO) o null si es una cuenta vieja. */
  politicaAceptadaEn: string | null;
  householdId: number;
  rolHogar: 'owner' | 'member';
  /** false en cuentas creadas con Google que nunca definieron contraseña. */
  tienePassword: boolean;
}

export type AuthResponse = Tokens & { user: User };

export function login(email: string, password: string) {
  return api<AuthResponse>('/auth/login', {
    method: 'POST',
    body: { email, password },
    auth: false,
  });
}

/**
 * Entra con Google mandando el ID token que devolvió Google. Si no había
 * cuenta con ese email, el backend la crea (`nuevo: true`).
 */
export function loginWithGoogle(idToken: string) {
  return api<AuthResponse & { nuevo: boolean }>('/auth/google', {
    method: 'POST',
    body: { idToken },
    auth: false,
  });
}

export function register(nombre: string, email: string, password: string) {
  return api<AuthResponse>('/auth/register', {
    method: 'POST',
    body: { nombre, email, password },
    auth: false,
  });
}

export interface UpdateMeInput {
  nombre?: string;
  apellido?: string | null;
  telefono?: string | null;
  email?: string;
}

/** Guarda los datos personales del usuario. */
export function updateMe(input: UpdateMeInput) {
  return api<User>('/auth/me', { method: 'PATCH', body: input });
}

/**
 * Pide el código de recuperación. Responde igual exista o no la cuenta, así
 * que la pantalla no puede (ni debe) distinguir los dos casos.
 */
export function forgotPassword(email: string) {
  return api<{ mensaje: string }>('/auth/forgot-password', {
    method: 'POST',
    body: { email },
    auth: false,
  });
}

/** Cambia la contraseña con el código que llegó por mail. */
export function resetPassword(codigo: string, password: string) {
  return api<{ mensaje: string }>('/auth/reset-password', {
    method: 'POST',
    body: { codigo, password },
    auth: false,
  });
}

export interface ResultadoBorrado {
  hogarBorrado: boolean;
  nuevoAdministrador: string | null;
}

/**
 * Cómo se confirma el borrado: con la contraseña o, en cuentas de Google sin
 * contraseña, volviendo a entrar con Google.
 */
export type ConfirmacionBorrado = { password: string } | { googleIdToken: string };

/** Borra la cuenta. Pide confirmar la identidad porque es irreversible. */
export function deleteAccount(confirmacion: ConfirmacionBorrado) {
  return api<ResultadoBorrado>('/auth/me', { method: 'DELETE', body: confirmacion });
}

/** Usuario autenticado; sirve para restaurar la sesión al abrir la app. */
export function me() {
  return api<User>('/auth/me');
}

export interface Miembro {
  id: number;
  nombre: string;
  apellido: string | null;
  email: string;
  rolHogar: 'owner' | 'member';
}

export interface Household {
  id: number;
  nombre: string;
  members: Miembro[];
}

export function getHousehold() {
  return api<Household>('/household');
}

export interface Invitation {
  id: number;
  /** Cómo mostrarla en la lista de pendientes ("Tío Andrés"). */
  nombre: string | null;
  email: string;
  /** Código que la persona invitada usa para unirse. */
  codigo: string;
  estado: 'pendiente' | 'aceptada' | 'cancelada';
  expiraEn: string;
  vencida: boolean;
}

export function getInvitations() {
  return api<Invitation[]>('/household/invitations');
}

export function invite(email: string, nombre?: string | null) {
  return api<Invitation>('/household/invitations', {
    method: 'POST',
    body: { email, nombre: nombre?.trim() || null },
  });
}

/** Lo que se muestra antes de aceptar: a qué hogar entra y qué deja atrás. */
export interface InvitationPreview {
  codigo: string;
  invitadoPor: string;
  hogar: {
    id: number;
    nombre: string;
    miembros: { id: number; nombre: string; apellido: string | null }[];
  };
  dejaAtras: { productos: number; quedaVacio: boolean } | null;
}

export function previewInvitation(codigo: string) {
  return api<InvitationPreview>(`/household/invitations/preview?codigo=${encodeURIComponent(codigo)}`);
}

export function rejectInvitation(codigo: string) {
  return api<{ rechazada: boolean }>('/household/invitations/reject', {
    method: 'POST',
    body: { codigo },
  });
}

/** Invitaciones dirigidas a mi email que siguen vigentes. */
export function myInvitations() {
  return api<Invitation[]>('/household/invitations/mine');
}

/** Saca a alguien del hogar. Solo puede quien administra. */
export function removeMember(memberId: number) {
  return api<Household>(`/household/members/${memberId}`, { method: 'DELETE' });
}

export function cancelInvitation(id: number) {
  return api<Invitation>(`/household/invitations/${id}`, { method: 'DELETE' });
}

export function acceptInvitation(codigo: string) {
  return api<Household>('/household/invitations/accept', { method: 'POST', body: { codigo } });
}
