import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  Dimensions,
  Keyboard,
  Platform,
  ScrollView,
  StyleSheet,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Screen } from '@/components/ui';
import { KeyboardScrollContext } from '@/components/keyboard-scroll';
import { spacing } from '@/theme';

export type FormScreenProps = {
  children: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  /**
   * Se llama además del manejo interno del teclado. Sirve para que la pantalla
   * sepa cuánto se scrolleó (ver `useHeaderScroll`).
   */
  onScroll?: (e: NativeSyntheticEvent<NativeScrollEvent>) => void;
};

/** Aire que queda entre el campo enfocado y el borde del teclado. */
const MARGIN = 16;

/**
 * Pantalla de formulario con manejo suave del teclado. Hace dos cosas:
 *
 * 1. **Transición fluida**: usa `automaticallyAdjustKeyboardInsets`, que en iOS
 *    anima los *insets del scroll* con la curva nativa del teclado. A diferencia
 *    de `KeyboardAvoidingView` (que empuja cambiando el padding) acá el layout
 *    no se recalcula, así que no hay saltos.
 * 2. **Campo enfocado siempre visible**: los insets solos no scrollean, así que
 *    cada `Input` avisa por contexto cuándo toma foco y, si el teclado lo tapa,
 *    la pantalla scrollea lo justo y necesario.
 */
export function FormScreen({ children, contentStyle, onScroll: onScrollExterno }: FormScreenProps) {
  const scrollRef = useRef<ScrollView>(null);
  const scrollY = useRef(0);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    // En iOS los eventos "will" avisan antes de que el teclado se muestre, así
    // que ya sabemos su altura cuando el input pide hacerse visible.
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const show = Keyboard.addListener(showEvent, (e) =>
      setKeyboardHeight(e.endCoordinates.height),
    );
    const hide = Keyboard.addListener(hideEvent, () => setKeyboardHeight(0));

    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const onScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrollY.current = e.nativeEvent.contentOffset.y;
      onScrollExterno?.(e);
    },
    [onScrollExterno],
  );

  const ensureVisible = useCallback(
    (inputBottomY: number) => {
      if (keyboardHeight <= 0) return;
      const keyboardTop = Dimensions.get('window').height - keyboardHeight;
      const overlap = inputBottomY + MARGIN - keyboardTop;
      if (overlap > 0) {
        scrollRef.current?.scrollTo({ y: scrollY.current + overlap, animated: true });
      }
    },
    [keyboardHeight],
  );

  const value = useMemo(() => ({ ensureVisible }), [ensureVisible]);

  return (
    <KeyboardScrollContext.Provider value={value}>
      <Screen>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={[styles.content, contentStyle]}
          onScroll={onScroll}
          scrollEventThrottle={16}
          // Deja tocar botones sin tener que cerrar el teclado primero.
          keyboardShouldPersistTaps="handled"
          // iOS: se puede cerrar el teclado arrastrando, siguiéndolo con el dedo.
          keyboardDismissMode="interactive"
          // iOS: insets animados con la curva nativa del teclado.
          automaticallyAdjustKeyboardInsets
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      </Screen>
    </KeyboardScrollContext.Provider>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: spacing['5xl'],
    paddingBottom: spacing['5xl'],
  },
});
