import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, fonts } from '@/theme';
import { Text } from './Text';

export type LogoProps = {
  /** Lado del cuadrado (o alto del texto en la variante `wordmark`). */
  size?: number;
  /**
   * `icon` es el cuadrado verde del ícono de la app.
   * `wordmark` es solo la palabra, para las pantallas donde el cuadrado compite
   * con el resto del contenido (login y registro).
   */
  variant?: 'icon' | 'wordmark';
  style?: StyleProp<ViewStyle>;
};

/**
 * Logo de Vesta (`logo-vesta` en Figma): cuadrado verde con la palabra en
 * blanco, con el radio de un ícono de app.
 *
 * Las proporciones del diseño (200 de lado, radio 44, texto 64) se guardan como
 * fracciones para que el logo se vea igual en cualquier tamaño en vez de tener
 * un radio fijo que se deforma al achicarlo.
 */
export function Logo({ size = 96, variant = 'icon', style }: LogoProps) {
  if (variant === 'wordmark') {
    return (
      <Text
        accessibilityRole="image"
        accessibilityLabel="Vesta"
        style={[styles.wordmark, { fontSize: size }, style as never]}
      >
        Vesta
      </Text>
    );
  }

  return (
    <View
      accessibilityRole="image"
      accessibilityLabel="Vesta"
      style={[
        styles.caja,
        { width: size, height: size, borderRadius: size * PROPORCION_RADIO },
        style,
      ]}
    >
      <Text style={[styles.texto, { fontSize: size * PROPORCION_TEXTO }]}>Vesta</Text>
    </View>
  );
}

const PROPORCION_RADIO = 44 / 200;
const PROPORCION_TEXTO = 64 / 200;

const styles = StyleSheet.create({
  caja: {
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  wordmark: {
    fontFamily: fonts.display,
    color: colors.text,
    includeFontPadding: false,
    textAlign: 'center',
  },
  texto: {
    fontFamily: fonts.display,
    color: colors.textOnBrand,
    // Abril Fatface trae mucho espacio arriba; sin esto el texto queda alto.
    includeFontPadding: false,
    textAlign: 'center',
  },
});
