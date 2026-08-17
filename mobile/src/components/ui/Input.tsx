import { useRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import { useKeyboardScroll } from '@/components/keyboard-scroll';
import { colors, fonts, fontSizes, radii, sizes, spacing } from '@/theme';
import { Text } from './Text';

export type InputProps = Omit<TextInputProps, 'style'> & {
  /** Label sobre el campo (Outfit SemiBold 14). */
  label?: string;
  /** Mensaje de error; pinta el borde de acento. */
  error?: string;
  /** Muestra el ojito para revelar la contraseña. */
  secureToggle?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
};

/**
 * Campo de texto de Vesta: alto 52, radio 14, borde sage y label arriba.
 * Con `secureToggle` agrega el ojo para mostrar/ocultar la contraseña.
 */
export function Input({
  label,
  error,
  secureToggle = false,
  containerStyle,
  secureTextEntry,
  onFocus,
  onBlur,
  ...rest
}: InputProps) {
  const [hidden, setHidden] = useState(true);
  const [focused, setFocused] = useState(false);
  const isSecure = secureToggle ? hidden : secureTextEntry;

  const boxRef = useRef<View>(null);
  const keyboardScroll = useKeyboardScroll();

  // Tipos derivados de TextInputProps: React Native los fue cambiando entre
  // versiones (FocusEvent/BlurEvent en 0.81) y así no quedan hardcodeados.
  const handleFocus: NonNullable<TextInputProps['onFocus']> = (e) => {
    setFocused(true);
    onFocus?.(e);

    // Si el campo queda tapado por el teclado, FormScreen lo sube. El pequeño
    // delay le da tiempo al teclado a reportar su altura antes de medir.
    if (keyboardScroll) {
      setTimeout(() => {
        boxRef.current?.measureInWindow((_x, y, _w, height) => {
          keyboardScroll.ensureVisible(y + height);
        });
      }, 120);
    }
  };

  const handleBlur: NonNullable<TextInputProps['onBlur']> = (e) => {
    setFocused(false);
    onBlur?.(e);
  };

  return (
    <View style={[styles.container, containerStyle]}>
      {label ? <Text variant="label">{label}</Text> : null}

      <View
        ref={boxRef}
        style={[styles.box, focused ? styles.boxFocused : null, error ? styles.boxError : null]}
      >
        <TextInput
          style={styles.input}
          placeholderTextColor={colors.textSubtle}
          secureTextEntry={isSecure}
          onFocus={handleFocus}
          onBlur={handleBlur}
          {...rest}
        />

        {secureToggle ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Mostrar contraseña' : 'Ocultar contraseña'}
            hitSlop={8}
            onPress={() => setHidden((h) => !h)}
          >
            {hidden ? (
              <EyeOff size={sizes.iconLg} color={colors.textSubtle} />
            ) : (
              <Eye size={sizes.iconLg} color={colors.textSubtle} />
            )}
          </Pressable>
        ) : null}
      </View>

      {error ? (
        <Text variant="caption" color={colors.accent}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    gap: spacing.md,
  },
  box: {
    height: sizes.input,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.brandBorder,
    borderRadius: radii.input,
    paddingHorizontal: spacing['3xl'],
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  boxFocused: {
    borderColor: colors.brand,
  },
  boxError: {
    borderColor: colors.accent,
  },
  input: {
    flex: 1,
    fontFamily: fonts.headingRegular,
    fontSize: fontSizes.base,
    color: colors.text,
    // Sin padding vertical: el alto lo fija el contenedor.
    paddingVertical: 0,
  },
});
