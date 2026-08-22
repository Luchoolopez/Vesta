import { Pressable, StyleSheet, View } from 'react-native';
import { ChevronLeft } from 'lucide-react-native';
import { colors, fonts, fontSizes, radii, sizes, spacing } from '@/theme';
import { HeaderFondo } from './HeaderFondo';
import { Text } from './Text';

export type ScreenHeaderProps = {
  title: string;
  onBack: () => void;
  /** Contenido opcional a la derecha; ocupa el lugar del espaciador. */
  right?: React.ReactNode;
  /**
   * Si el contenido de abajo ya se scrolleó. Con `useHeaderScroll` el header se
   * vuelve translúcido y el contenido pasa por debajo.
   */
  scrolled?: boolean;
  /**
   * Deja el header flotando sobre el contenido. La pantalla tiene que dejarle
   * lugar arriba con `paddingTop: ALTO_HEADER`.
   */
  floating?: boolean;
};

/** Alto del header, para que las pantallas flotantes reserven ese espacio. */
export const ALTO_HEADER = sizes.headerButton + spacing.lg * 2;

/** Encabezado con back en caja y título centrado (pantallas de detalle/alta). */
export function ScreenHeader({
  title,
  onBack,
  right,
  scrolled = false,
  floating = false,
}: ScreenHeaderProps) {
  return (
    <View style={[styles.header, floating && styles.flotante]}>
      {floating ? <HeaderFondo scrolled={scrolled} /> : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Volver"
        onPress={onBack}
        hitSlop={8}
        style={({ pressed }) => [styles.backBox, pressed && styles.pressed]}
      >
        <ChevronLeft size={sizes.iconSm} color={colors.text} />
      </Pressable>

      <Text style={styles.title}>{title}</Text>

      {/* Mismo ancho que el back, para que el título quede centrado. */}
      <View style={styles.side}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.screen,
    paddingVertical: spacing.lg,
  },
  flotante: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  backBox: {
    width: sizes.headerButton,
    height: sizes.headerButton,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  side: {
    width: sizes.headerButton,
    height: sizes.headerButton,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
  title: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.lg,
    color: colors.text,
  },
});
