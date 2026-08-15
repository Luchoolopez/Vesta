import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radii, spacing } from '@/theme';
import { Text } from './Text';

export type BadgeProps = {
  label: string;
  style?: StyleProp<ViewStyle>;
};

/** Píldora informativa (ej. "12 productos"). */
export function Badge({ label, style }: BadgeProps) {
  return (
    <View style={[styles.badge, style]}>
      <Text variant="badge">{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.pill,
    alignSelf: 'flex-start',
  },
});
