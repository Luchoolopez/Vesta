import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import type { ReactNode } from 'react';
import { colors, fonts, fontSizes, radii, spacing } from '@/theme';
import { Text } from './Text';

export type FieldProps = {
  label: string;
  children: ReactNode;
  /** Si se pasa, todo el campo es táctil (selects, fecha). */
  onPress?: () => void;
  /** Quita el marco: para cuando el hijo ya lo trae (ej. Stepper). */
  bare?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * Campo de formulario de las pantallas de la app (alto 48, radio 12, borde
 * neutro). Es el segundo estilo de campo del diseño: el de login/registro es
 * más alto y con borde sage, y lo maneja `Input`.
 */
export function Field({ label, children, onPress, bare = false, style }: FieldProps) {
  const box = bare ? children : <View style={styles.box}>{children}</View>;

  return (
    <View style={[styles.container, style]}>
      <Text style={styles.label}>{label}</Text>
      {onPress ? (
        <Pressable
          accessibilityRole="button"
          onPress={onPress}
          style={({ pressed }) => [styles.box, pressed && styles.pressed]}
        >
          {children}
        </Pressable>
      ) : (
        box
      )}
    </View>
  );
}

export const fieldStyles = StyleSheet.create({
  /** Alto/rádio/borde compartidos por todos los campos de este estilo. */
  shell: {
    height: 48,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.xl,
  },
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    gap: spacing.md,
  },
  label: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.chip,
    color: colors.textMuted,
  },
  box: {
    ...fieldStyles.shell,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing['3xl'],
  },
  pressed: {
    opacity: 0.75,
  },
});
