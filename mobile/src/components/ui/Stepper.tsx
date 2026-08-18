import { Pressable, StyleSheet, View } from 'react-native';
import { colors, fonts, fontSizes, radii, spacing } from '@/theme';
import { fieldStyles } from './Field';
import { Text } from './Text';

export type StepperProps = {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
};

/** Stepper de formulario: −/+ de 36 dentro del marco de campo. */
export function Stepper({ value, onChange, min = 0, max = 999 }: StepperProps) {
  return (
    <View style={styles.box}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Restar"
        disabled={value <= min}
        onPress={() => onChange(Math.max(min, value - 1))}
        style={({ pressed }) => [styles.btn, value <= min && styles.disabled, pressed && styles.pressed]}
      >
        <Text style={styles.sign}>−</Text>
      </Pressable>

      <Text style={styles.value}>{value}</Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Sumar"
        disabled={value >= max}
        onPress={() => onChange(Math.min(max, value + 1))}
        style={({ pressed }) => [styles.btn, value >= max && styles.disabled, pressed && styles.pressed]}
      >
        <Text style={styles.sign}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    ...fieldStyles.shell,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.sm,
  },
  btn: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.4,
  },
  pressed: {
    opacity: 0.6,
  },
  sign: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.sm,
    color: colors.textMuted,
  },
  value: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.md,
    color: colors.text,
  },
});
