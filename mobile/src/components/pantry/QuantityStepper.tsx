import { Pressable, StyleSheet, View } from 'react-native';
import { Minus, Plus } from 'lucide-react-native';
import { Text } from '@/components/ui';
import { colors, radii, spacing } from '@/theme';

export type QuantityStepperProps = {
  value: number;
  onChange: (delta: number) => void;
  disabled?: boolean;
};

/** Control −/+ para descontar o reponer stock de un toque. */
export function QuantityStepper({ value, onChange, disabled = false }: QuantityStepperProps) {
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Restar uno"
        disabled={disabled || value <= 0}
        onPress={() => onChange(-1)}
        style={({ pressed }) => [
          styles.btn,
          (disabled || value <= 0) && styles.btnDisabled,
          pressed && styles.pressed,
        ]}
        hitSlop={4}
      >
        <Minus size={16} color={colors.text} />
      </Pressable>

      <Text variant="chip" style={styles.value}>
        {value}
      </Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Sumar uno"
        disabled={disabled}
        onPress={() => onChange(1)}
        style={({ pressed }) => [styles.btn, disabled && styles.btnDisabled, pressed && styles.pressed]}
        hitSlop={4}
      >
        <Plus size={16} color={colors.text} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  btn: {
    width: 28,
    height: 28,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnDisabled: {
    opacity: 0.4,
  },
  pressed: {
    opacity: 0.6,
  },
  value: {
    minWidth: 20,
    textAlign: 'center',
  },
});
