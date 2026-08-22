import type { UpdateMeInput, User } from '@/api/auth.api';

export type ValoresPerfil = {
  nombre: string;
  apellido: string;
  email: string;
};

/**
 * Arma el cuerpo del PATCH con **solo lo que cambió**.
 *
 * Mandar el objeto entero funcionaría, pero pisaría con lo que había en pantalla
 * cambios hechos desde otro lado, y haría fallar la validación de email único
 * cada vez que se guarda sin tocar el email.
 *
 * Los opcionales vacíos viajan como `null` (borrar el apellido es un cambio
 * válido); el nombre no, porque es obligatorio.
 */
export function calcularCambiosPerfil(
  user: Pick<User, 'nombre' | 'apellido' | 'email'> | null | undefined,
  valores: ValoresPerfil,
): UpdateMeInput {
  const cambios: UpdateMeInput = {};

  const nombre = valores.nombre.trim();
  const apellido = valores.apellido.trim() || null;
  const email = valores.email.trim().toLowerCase();

  if (nombre !== user?.nombre) cambios.nombre = nombre;
  if (apellido !== (user?.apellido ?? null)) cambios.apellido = apellido;
  if (email !== user?.email) cambios.email = email;

  return cambios;
}

/** Iniciales para el avatar: del nombre y el apellido, o "?" si no hay nada. */
export function iniciales(nombre?: string | null, apellido?: string | null): string {
  const letras = `${nombre?.trim()[0] ?? ''}${apellido?.trim()[0] ?? ''}`;
  return letras.toUpperCase() || '?';
}
