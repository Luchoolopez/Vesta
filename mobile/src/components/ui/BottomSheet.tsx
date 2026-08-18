import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import type { ReactNode } from 'react';
import { colors, fonts, fontSizes, radii, spacing } from '@/theme';
import { Text } from './Text';

export type BottomSheetProps = {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
};

/**
 * Hoja inferior con fondo atenuado, manija y esquinas redondeadas.
 *
 * Se dibuja como una capa absoluta en vez de usar el `Modal` de React Native:
 * son menos piezas y se comporta igual en web y en nativo. Como queda dentro de
 * la pantalla, la bottom nav sigue visible por debajo (el diseño la muestra
 * atenuada detrás de la hoja).
 *
 * ⚠️ Colocarla como hija directa de `Screen`, no dentro de un ScrollView: si no,
 * el scroll la recorta.
 *
 * Mejoras:
 * - Animación de slide-up / slide-down + fade del backdrop.
 * - ScrollView interno con `automaticallyAdjustKeyboardInsets` (iOS) para que
 *   el teclado no tape los campos; `keyboardShouldPersistTaps="handled"` para
 *   que los botones sigan funcionando sin cerrar el teclado primero.
 */
export function BottomSheet({ visible, onClose, title, children }: BottomSheetProps) {
  // Controla si el componente está montado (se desmonta DESPUÉS de la animación de cierre).
  const [mounted, setMounted] = useState(false);
  const translateY = useRef(new Animated.Value(400)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          tension: 65,
          friction: 11,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    } else if (mounted) {
      Keyboard.dismiss();
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: 400,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start(() => {
        // Desmontar solo cuando la animación de salida terminó.
        setMounted(false);
      });
    }
  }, [visible, mounted, translateY, backdropOpacity]);

  const handleClose = useCallback(() => {
    Keyboard.dismiss();
    onClose();
  }, [onClose]);

  if (!mounted) return null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: backdropOpacity }]}>
        <Pressable
          style={styles.backdrop}
          onPress={handleClose}
          accessibilityLabel="Cerrar"
        />
      </Animated.View>

      <Animated.View style={[styles.sheet, { transform: [{ translateY }] }]}>
        <View style={styles.handleContainer}>
          <View style={styles.handle} />
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          bounces={false}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
        >
          {title ? <Text style={styles.title}>{title}</Text> : null}
          {children}
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(17, 24, 39, 0.24)',
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    borderTopLeftRadius: radii.illustrationLg,
    borderTopRightRadius: radii.illustrationLg,
    boxShadow: '0px -8px 12px rgba(17, 24, 39, 0.1)',
    // Limitar la altura máxima para que no tape toda la pantalla.
    maxHeight: '85%',
  },
  handleContainer: {
    alignItems: 'center',
    paddingTop: spacing.xl,
    paddingBottom: spacing.xs,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
  },
  content: {
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.md,
    paddingBottom: spacing['5xl'],
    gap: spacing['4xl'],
  },
  title: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.lg,
    color: colors.text,
  },
});
