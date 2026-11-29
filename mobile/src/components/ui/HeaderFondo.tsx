import { Platform, StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { colors } from '@/theme';

export type HeaderFondoProps = {
  /** Cuando el contenido ya se scrolleó, el header flota y se vuelve translúcido. */
  scrolled: boolean;
};

/**
 * Fondo del header: transparente arriba de todo y translúcido con desenfoque
 * apenas se scrollea, para que el contenido se vea pasar por debajo.
 *
 * Es una capa aparte (absoluta detrás del contenido del header) y no el fondo
 * del header en sí, porque el desenfoque tiene que quedar por detrás del texto:
 * si el `BlurView` envolviera al título, lo desenfocaría también.
 *
 * En Android el desenfoque de `expo-blur` es caro y en gamas bajas se nota, así
 * que ahí se usa un fondo casi opaco: se ve parecido y no cuesta nada.
 *
 * En la web también: ahí `BlurView` es `backdrop-filter: blur()`, que el
 * navegador recalcula en cada cuadro mientras el contenido pasa por debajo. En
 * Chrome de Android trababa el scroll. Ojo que en el navegador del celular
 * `Platform.OS` es `'web'`, no `'android'`: el chequeo anterior no lo cubría.
 */
export function HeaderFondo({ scrolled }: HeaderFondoProps) {
  if (!scrolled) return null;

  const borde = <View style={styles.borde} />;

  if (Platform.OS === 'android' || Platform.OS === 'web') {
    return (
      <View style={[StyleSheet.absoluteFill, styles.solido]} pointerEvents="none">
        {borde}
      </View>
    );
  }

  return (
    <BlurView intensity={40} tint="light" style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={[StyleSheet.absoluteFill, styles.velo]} />
      {borde}
    </BlurView>
  );
}

const styles = StyleSheet.create({
  /**
   * Un velo por encima del desenfoque: sin esto, sobre contenido oscuro el
   * texto del header pierde contraste.
   */
  velo: {
    backgroundColor: 'rgba(249, 250, 251, 0.72)',
  },
  solido: {
    backgroundColor: 'rgba(249, 250, 251, 0.96)',
  },
  borde: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
});
