import { Pressable, StyleSheet } from 'react-native';
import { Camera } from 'lucide-react-native';
import { colors, fonts, fontSizes, radii, spacing } from '@/theme';
import { Text } from '@/components/ui';

/**
 * Botón "Escanear" del campo de nombre.
 * El escaneo real (cámara + Open Food Facts) es post-MVP; ver `to_do.md`.
 */
export function ScanButton({ onPress }: { onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Escanear código de barras"
      onPress={onPress}
      style={({ pressed }) => [styles.btn, pressed && styles.pressed]}
      hitSlop={6}
    >
      <Camera size={14} color={colors.brand} />
      <Text style={styles.label}>Escanear</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.brandSoft,
    borderRadius: radii.md,
  },
  pressed: {
    opacity: 0.7,
  },
  label: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.badge,
    color: colors.brand,
  },
});
