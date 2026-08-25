import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors, fonts, fontSizes, radii, shadows, sizes, spacing } from '@/theme';
import { Text } from './Text';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'accent' | 'danger';

export type ButtonProps = Omit<PressableProps, 'style' | 'children'> & {
  title: string;
  variant?: ButtonVariant;
  loading?: boolean;
  /** Ícono opcional a la izquierda del texto. */
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * Botón de Vesta.
 * `primary` es el CTA del diseño: verde de marca, 56 de alto, radio 16 y
 * sombra suave. `secondary` es el mismo cuerpo con borde y fondo blanco;
 * `ghost` es solo texto.
 */
export function Button({
  title,
  variant = 'primary',
  loading = false,
  icon,
  disabled,
  style,
  ...rest
}: ButtonProps) {
  const sobreColor = variant === 'primary' || variant === 'accent' || variant === 'danger';
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!isDisabled, busy: loading }}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        pressed && !isDisabled ? styles.pressed : null,
        isDisabled ? styles.disabled : null,
        style,
      ]}
      {...rest}
    >
      {/*
        Al cargar se muestra el spinner Y el texto: hay acciones que tardan
        varios segundos (como pedirle recetas a la IA) y dejar solo el spinner
        no le dice al usuario qué está pasando.
      */}
      {loading ? (
        <ActivityIndicator color={sobreColor ? colors.textOnBrand : colors.brand} />
      ) : (
        icon
      )}
      <Text style={[styles.label, sobreColor ? styles.labelOnBrand : null]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    height: sizes.button,
    borderRadius: radii.button,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing['3xl'],
    width: '100%',
  },
  primary: {
    backgroundColor: colors.brand,
    ...shadows.button,
  },
  secondary: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.brandBorder,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  accent: {
    backgroundColor: colors.accent,
    ...shadows.accentButton,
  },
  /** Acciones destructivas e irreversibles (borrar la cuenta). */
  danger: {
    backgroundColor: colors.danger,
  },
  pressed: {
    opacity: 0.85,
  },
  disabled: {
    opacity: 0.5,
  },
  label: {
    fontFamily: fonts.headingSemibold,
    fontSize: fontSizes.md,
    color: colors.brand,
  },
  labelOnBrand: {
    color: colors.textOnBrand,
  },
});
