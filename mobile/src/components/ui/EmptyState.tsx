import { StyleSheet, View } from 'react-native';
import { colors, fonts, fontSizes, radii, spacing } from '@/theme';
import { Button } from './Button';
import { Text } from './Text';

export type EmptyStateProps = {
  /** Ícono Lucide ya dimensionado (50px en el diseño). */
  icon: React.ReactNode;
  title: string;
  message: string;
  /** Tinte de la caja del ícono; por defecto el verde de marca. */
  tone?: string;
  /** CTA opcional: solo la pantalla de recetas lo usa. */
  actionLabel?: string;
  onAction?: () => void;
};

/**
 * Estado vacío de pantalla completa: ilustración, título, bajada y CTA opcional.
 *
 * Los cuatro estados vacíos del diseño (`26:509`, `26:580`, `26:636`, `26:687`)
 * son el mismo bloque con valores algo distintos entre sí — radio 24 vs 28, gap
 * 20 vs 24, título 20 vs 22px, bajada `#6b7280` vs `#4b5563`, y el glifo a 50px
 * en despensa pero a 40 en recetas y alertas. Se unificaron acá con los tokens
 * existentes (glifo 50) para que las cuatro pantallas se vean iguales; si el
 * diseño se emparejaba a futuro, se ajusta en un solo lugar.
 */
export function EmptyState({
  icon,
  title,
  message,
  tone = colors.brandSoft,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <View style={[styles.illustration, { backgroundColor: tone }]}>{icon}</View>

      <View style={styles.textBlock}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.message}>{message}</Text>
      </View>

      {actionLabel && onAction ? (
        <View style={styles.action}>
          <Button title={actionLabel} onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: spacing['5xl'],
    gap: spacing.screen,
  },
  illustration: {
    width: 110,
    height: 110,
    borderRadius: radii.illustrationLg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textBlock: {
    alignItems: 'center',
    gap: spacing.xl,
  },
  title: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.xl,
    color: colors.text,
    textAlign: 'center',
  },
  message: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.sm,
    lineHeight: fontSizes.sm * 1.5,
    color: colors.textMuted,
    textAlign: 'center',
  },
  action: {
    alignSelf: 'stretch',
    paddingHorizontal: spacing['5xl'],
  },
});
