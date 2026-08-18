import { Pressable, StyleSheet, View } from 'react-native';
import type { ReactNode } from 'react';
import { colors, fonts, fontSizes, radii, spacing } from '@/theme';
import { Text } from './Text';

export type BottomSheetProps = {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
};

/**
 * Hoja inferior con fondo atenuado, manija y esquinas redondeadas.
 *
 * Se dibuja como una capa absoluta en vez de usar el `Modal` de React Native:
 * son menos piezas y se comporta igual en web y en nativo. Como queda dentro de
 * la pantalla, la bottom nav sigue visible por debajo (el diseño la muestra
 * atenuada detrás de la hoja).
 *
 * ⚠️ Colocarla como hija directa de `Screen`, no dentro de un ScrollView: si no,
 * el scroll la recorta.
 */
export function BottomSheet({ visible, onClose, title, children }: BottomSheetProps) {
  if (!visible) return null;

  return (
    <View style={StyleSheet.absoluteFill}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Cerrar" />

      <View style={styles.sheet}>
        <View style={styles.handleContainer}>
          <View style={styles.handle} />
        </View>

        <View style={styles.content}>
          {title ? <Text style={styles.title}>{title}</Text> : null}
          {children}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(17, 24, 39, 0.24)',
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    borderTopLeftRadius: radii.illustrationLg,
    borderTopRightRadius: radii.illustrationLg,
    boxShadow: '0px -8px 12px rgba(17, 24, 39, 0.1)',
  },
  handleContainer: {
    alignItems: 'center',
    paddingTop: spacing.xl,
    paddingBottom: spacing.xs,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
  },
  content: {
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.md,
    paddingBottom: spacing['5xl'],
    gap: spacing['4xl'],
  },
  title: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.lg,
    color: colors.text,
  },
});
