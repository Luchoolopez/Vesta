import { StyleSheet, View } from 'react-native';
import { colors, radii, spacing } from '@/theme';

/**
 * Ilustración decorativa de la despensa (frascos sobre un estante).
 * Se dibuja con Views, tal cual el diseño de Figma — no es una imagen.
 */
export function PantryIllustration() {
  return (
    <View style={styles.container}>
      <View style={styles.art}>
        <View style={styles.plate} />
        <View style={styles.jars}>
          <View style={styles.jar1} />
          <View style={styles.jar2} />
          <View style={styles.jar3} />
        </View>
        <View style={styles.shelfLine} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 280,
    height: 240,
    backgroundColor: colors.brandSoft,
    borderRadius: radii.illustrationLg,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  art: {
    alignItems: 'center',
    gap: spacing['4xl'],
  },
  plate: {
    width: 120,
    height: 12,
    borderRadius: radii.sm,
    backgroundColor: colors.brandSofter,
  },
  jars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing['3xl'],
  },
  jar1: {
    width: 48,
    height: 80,
    borderRadius: radii.xl,
    backgroundColor: colors.brand,
  },
  jar2: {
    width: 36,
    height: 60,
    borderRadius: radii.md,
    backgroundColor: colors.accent,
  },
  jar3: {
    width: 44,
    height: 90,
    borderRadius: radii.lg,
    backgroundColor: colors.brandBorder,
  },
  shelfLine: {
    width: 200,
    height: 4,
    backgroundColor: colors.text,
    opacity: 0.1,
  },
});
