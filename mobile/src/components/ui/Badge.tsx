import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radii, spacing } from '@/theme';
import { Text } from './Text';

/** Tono de la píldora: neutral informa, brand/accent clasifican. */
export type BadgeTone = 'neutral' | 'brand' | 'accent';

export type BadgeProps = {
  label: string;
  tone?: BadgeTone;
  style?: StyleProp<ViewStyle>;
};

const fondos: Record<BadgeTone, string> = {
  neutral: colors.surfaceMuted,
  brand: colors.brandSoft,
  accent: colors.accentSoft,
};

const textos: Record<BadgeTone, string> = {
  neutral: colors.textSoft,
  brand: colors.brand,
  accent: colors.accent,
};

/** Píldora informativa (ej. "12 productos"). */
export function Badge({ label, tone = 'neutral', style }: BadgeProps) {
  return (
    <View style={[styles.badge, { backgroundColor: fondos[tone] }, style]}>
      <Text variant="badge" color={textos[tone]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    alignSelf: 'flex-start',
  },
});
