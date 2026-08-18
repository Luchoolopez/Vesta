import { Pressable, StyleSheet, View } from 'react-native';
import { colors, fonts, fontSizes, radii, spacing } from '@/theme';
import { fieldStyles, type FieldTone } from './Field';
import { Text } from './Text';

export type StepperProps = {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  /** Se muestra junto al número (ej. la unidad: "2 latas"). */
  suffix?: string;
  /**
   * `surface` = marco blanco con botones grises (sobre el fondo de pantalla).
   * `muted` = marco gris con botones blancos (dentro de una hoja inferior).
   */
  tone?: FieldTone;
  /** Sin marco ni ancho completo: para meterlo al lado de una etiqueta. */
  compact?: boolean;
};

/** Stepper dentro del marco de campo. */
export function Stepper({
  value,
  onChange,
  min = 0,
  max = 999,
  suffix,
  tone = 'surface',
  compact = false,
}: StepperProps) {
  const muted = tone === 'muted';

  const btnStyle = [styles.btn, compact ? styles.btnCompact : null, muted && styles.btnMuted];

  return (
    <View style={[compact ? styles.boxCompact : styles.box, !compact && muted && styles.boxMuted]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Restar"
        disabled={value <= min}
        onPress={() => onChange(Math.max(min, value - 1))}
        style={({ pressed }) => [...btnStyle, value <= min && styles.disabled, pressed && styles.pressed]}
      >
        <Text style={styles.sign}>−</Text>
      </Pressable>

      <Text style={[styles.value, (muted || compact) && styles.valueBold]}>
        {value}
        {suffix ? ` ${suffix}` : ''}
      </Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Sumar"
        disabled={value >= max}
        onPress={() => onChange(Math.min(max, value + 1))}
        style={({ pressed }) => [...btnStyle, value >= max && styles.disabled, pressed && styles.pressed]}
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
  boxMuted: {
    backgroundColor: colors.surfaceMuted,
  },
  /** Solo la fila −/valor/+, para acompañar a una etiqueta. */
  boxCompact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
  },
  btn: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnCompact: {
    width: 28,
    height: 28,
    borderRadius: radii.sm,
  },
  btnMuted: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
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
  valueBold: {
    fontFamily: fonts.bodyBold,
  },
});
