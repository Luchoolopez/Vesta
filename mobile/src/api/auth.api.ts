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
}

export type AuthResponse = Tokens & { user: User };

export function login(email: string, password: string) {
  return api<AuthResponse>('/auth/login', {
    method: 'POST',
    body: { email, password },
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

/** Usuario autenticado; sirve para restaurar la sesión al abrir la app. */
export function me() {
  return api<User>('/auth/me');
}

export interface Household {
  id: number;
  nombre: string;
  members: Pick<User, 'id' | 'nombre' | 'email' | 'rolHogar'>[];
}

export function getHousehold() {
  return api<Household>('/household');
}

export interface Invitation {
  id: number;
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

export function invite(email: string) {
  return api<Invitation>('/household/invitations', { method: 'POST', body: { email } });
}

export function cancelInvitation(id: number) {
  return api<Invitation>(`/household/invitations/${id}`, { method: 'DELETE' });
}

export function acceptInvitation(codigo: string) {
  return api<Household>('/household/invitations/accept', { method: 'POST', body: { codigo } });
}
