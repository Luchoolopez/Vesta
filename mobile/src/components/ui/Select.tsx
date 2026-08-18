import { useState } from 'react';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Check, ChevronDown, ChevronUp } from 'lucide-react-native';
import { colors, radii, sizes, spacing } from '@/theme';
import { Field } from './Field';
import { Text } from './Text';

export type SelectOption<T> = {
  value: T;
  label: string;
  /** Ícono opcional a la izquierda (ej. el de la ubicación). */
  icon?: ReactNode;
};

export type SelectProps<T> = {
  label: string;
  value: T | null;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  placeholder?: string;
};

/**
 * Desplegable con la lista de opciones en línea (se expande debajo del campo).
 *
 * Se expande en el flujo del formulario en vez de abrir una hoja: el Select vive
 * dentro de un ScrollView, donde una capa absoluta quedaría recortada, y así se
 * evita superponer una hoja sobre otra cuando el formulario ya está en una.
 */
export function Select<T extends string | number>({
  label,
  value,
  options,
  onChange,
  placeholder = 'Elegir…',
}: SelectProps<T>) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

  return (
    <View style={styles.container}>
      <Field label={label} onPress={() => setOpen((o) => !o)}>
        <View style={styles.selected}>
          {selected?.icon}
          <Text style={selected ? styles.text : styles.placeholder} numberOfLines={1}>
            {selected?.label ?? placeholder}
          </Text>
        </View>
        {open ? (
          <ChevronUp size={sizes.iconSm} color={colors.textMuted} />
        ) : (
          <ChevronDown size={sizes.iconSm} color={colors.textMuted} />
        )}
      </Field>

      {open ? (
        <View style={styles.options}>
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <Pressable
                key={String(opt.value)}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                onPress={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                style={({ pressed }) => [styles.option, pressed && styles.optionPressed]}
              >
                {opt.icon}
                <Text style={styles.optionText}>{opt.label}</Text>
                {isSelected ? <Check size={sizes.iconMd} color={colors.brand} /> : null}
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  selected: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  text: {
    color: colors.text,
  },
  placeholder: {
    color: colors.textSubtle,
  },
  options: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.xl,
    overflow: 'hidden',
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
    paddingHorizontal: spacing['3xl'],
    paddingVertical: spacing['2xl'],
  },
  optionPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  optionText: {
    flex: 1,
  },
});
