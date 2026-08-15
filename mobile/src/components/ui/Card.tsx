import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import type { ReactNode } from 'react';
import { colors, radii, spacing } from '@/theme';

export type CardProps = {
  children: ReactNode;
  /** Si se pasa, la tarjeta es táctil. */
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

/** Tarjeta blanca de Vesta: borde neutro, radio 14 y padding 14. */
export function Card({ children, onPress, style }: CardProps) {
  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [styles.card, pressed ? styles.pressed : null, style]}
      >
        {children}
      </Pressable>
    );
  }

  return <View style={[styles.card, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.card,
    padding: spacing['2xl'],
    gap: spacing.lg,
  },
  pressed: {
    opacity: 0.85,
  },
});
