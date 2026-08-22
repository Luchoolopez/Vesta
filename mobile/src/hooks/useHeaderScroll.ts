import { useCallback, useState } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

/** A partir de cuántos píxeles de scroll el header se vuelve translúcido. */
const UMBRAL = 12;

/**
 * Avisa cuándo el contenido se scrolleó lo suficiente como para que el header
 * deje de estar "apoyado" sobre el fondo y pase a flotar por encima.
 *
 * El estado cambia una sola vez al cruzar el umbral (no en cada píxel), así el
 * re-render ocurre dos veces por recorrido y no sesenta veces por segundo.
 */
export function useHeaderScroll() {
  const [scrolled, setScrolled] = useState(false);

  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const paso = e.nativeEvent.contentOffset.y > UMBRAL;
    setScrolled((actual) => (actual === paso ? actual : paso));
  }, []);

  return {
    scrolled,
    /** Props para pasarle tal cual al ScrollView/FlatList. */
    scrollProps: { onScroll, scrollEventThrottle: 16 },
  };
}
