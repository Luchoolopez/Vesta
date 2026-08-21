import { api } from './client';

export type TipoAlerta = 'por_vencer' | 'stock_bajo' | 'receta';

export interface Alerta {
  id: string;
  tipo: TipoAlerta;
  titulo: string;
  descripcion: string;
}

export interface Alertas {
  alertas: Alerta[];
  /** Consejo del día, rotativo. No depende del hogar. */
  tip: string;
}

export function listAlerts() {
  return api<Alertas>('/alerts');
}
