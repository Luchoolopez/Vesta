import { api, type Tokens } from './client';

export interface User {
  id: number;
  nombre: string;
  email: string;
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
