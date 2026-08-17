import { createContext, useContext } from 'react';

export interface KeyboardScrollValue {
  /**
   * Avisa que un campo tomó foco, con su borde inferior en coordenadas de
   * pantalla. Si el teclado lo tapa, la pantalla scrollea lo justo para dejarlo
   * visible.
   */
  ensureVisible: (inputBottomY: number) => void;
}

/**
 * Contexto propio (y no un import directo entre FormScreen e Input) para que no
 * se arme un ciclo: components/ui/index → Input → FormScreen → components/ui/index.
 */
export const KeyboardScrollContext = createContext<KeyboardScrollValue | null>(null);

export function useKeyboardScroll(): KeyboardScrollValue | null {
  return useContext(KeyboardScrollContext);
}
