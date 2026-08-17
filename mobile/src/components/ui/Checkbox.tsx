import { Pressable, StyleSheet, View } from 'react-native';
import { Check } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { colors, radii, spacing } from '@/theme';

export type CheckboxProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Texto o nodo a la derecha de la casilla. */
  children?: ReactNode;
  accessibilityLabel?: string;
};

/** Casilla de verificación (18px) con el estilo sage del diseño. */
export function Checkbox({ checked, onChange, children, accessibilityLabel }: CheckboxProps) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={accessibilityLabel}
      onPress={() => onChange(!checked)}
      style={styles.row}
      hitSlop={6}
    >
      <View style={[styles.box, checked ? styles.boxChecked : null]}>
        {checked ? <Check size={12} color={colors.textOnBrand} strokeWidth={3} /> : null}
      </View>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  box: {
    width: 18,
    height: 18,
    borderRadius: radii.xs,
    borderWidth: 1,
    borderColor: colors.brandBorder,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxChecked: {
    backgroundColor: colors.brand,
    borderColor: colors.brand,
  },
});
