import { useState } from 'react';
import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Check, ChevronDown } from 'lucide-react-native';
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

/** Desplegable: abre una hoja con las opciones. */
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
    <>
      <Field label={label} onPress={() => setOpen(true)}>
        <View style={styles.selected}>
          {selected?.icon}
          <Text style={selected ? styles.text : styles.placeholder} numberOfLines={1}>
            {selected?.label ?? placeholder}
          </Text>
        </View>
        <ChevronDown size={sizes.iconSm} color={colors.textMuted} />
      </Field>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
            <Text variant="label" style={styles.sheetTitle}>
              {label}
            </Text>
            <ScrollView showsVerticalScrollIndicator={false}>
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
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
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
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.4)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.screen,
    borderTopRightRadius: radii.screen,
    padding: spacing.screen,
    paddingBottom: spacing['5xl'],
    gap: spacing.md,
    maxHeight: '70%',
  },
  sheetTitle: {
    marginBottom: spacing.md,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
    paddingVertical: spacing['3xl'],
  },
  optionPressed: {
    opacity: 0.6,
  },
  optionText: {
    flex: 1,
  },
});
