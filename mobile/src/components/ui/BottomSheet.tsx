import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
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
/**
 * En web no hay driver nativo: si se pide, la animación puede no completarse y
 * el callback que desmonta la hoja nunca corre (quedaba pegada en pantalla).
 */
const USA_DRIVER_NATIVO = Platform.OS !== 'web';

/** Duración de la animación de apertura/cierre, en ms. */
const DURACION_CIERRE = 200;


export function BottomSheet({ visible, onClose, title, children }: BottomSheetProps) {
  // Se lee en cada render y no una vez al cargar el módulo: en la web la ventana
  // cambia de alto (barra del navegador, teclado, rotación) y, si la página cargaba
  // en una pestaña de fondo, el alto inicial era 0 y la hoja quedaba aplastada.
  const { height: alto } = useWindowDimensions();
  // Controla si el componente está montado (se desmonta DESPUÉS de la animación de cierre).
  const [mounted, setMounted] = useState(false);
  const translateY = useRef(new Animated.Value(400)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;

  /**
   * La hoja está anclada abajo, así que el teclado la tapaba entera. Se la sube
   * exactamente lo que mide el teclado, y se le recorta el alto máximo para que
   * no quede más alta que el espacio que queda libre.
   */
  const [alturaTeclado, setAlturaTeclado] = useState(0);
  const desplazamientoTeclado = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // En iOS los eventos "will" llegan antes de que el teclado aparezca, así que
    // la hoja se mueve junto con él en vez de saltar después.
    const eventoMostrar = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const eventoOcultar = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const animarA = (destino: number, duracion: number) =>
      Animated.timing(desplazamientoTeclado, {
        toValue: destino,
        duration: duracion,
        useNativeDriver: USA_DRIVER_NATIVO,
      }).start();

    const mostrar = Keyboard.addListener(eventoMostrar, (e) => {
      setAlturaTeclado(e.endCoordinates.height);
      animarA(-e.endCoordinates.height, e.duration || 250);
    });
    const ocultar = Keyboard.addListener(eventoOcultar, (e) => {
      setAlturaTeclado(0);
      animarA(0, e?.duration || 200);
    });

    return () => {
      mostrar.remove();
      ocultar.remove();
    };
  }, [desplazamientoTeclado]);

  // Solo se anima el cierre si la hoja llegó a abrirse alguna vez.
  const seAbrioAlgunaVez = useRef(false);

  useEffect(() => {
    if (visible) {
      seAbrioAlgunaVez.current = true;
      setMounted(true);
      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: USA_DRIVER_NATIVO,
          tension: 65,
          friction: 11,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: DURACION_CIERRE,
          useNativeDriver: USA_DRIVER_NATIVO,
        }),
      ]).start();
      return;
    }

    if (!seAbrioAlgunaVez.current) return;

    // Ojo: `mounted` NO va en las dependencias. Estaba, y como el efecto lo
    // modifica adentro, se reentraba a sí mismo.
    let cancelado = false;
    const desmontar = () => {
      if (!cancelado) setMounted(false);
    };
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: 400,
        duration: DURACION_CIERRE,
        useNativeDriver: USA_DRIVER_NATIVO,
      }),
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: DURACION_CIERRE,
        useNativeDriver: USA_DRIVER_NATIVO,
      }),
    ]).start(desmontar);

    // Respaldo: si el callback de la animación no llega (pasa en web), la hoja
    // se desmonta igual. Sin esto quedaba pegada aunque el estado ya fuera false.
    const respaldo = setTimeout(desmontar, DURACION_CIERRE + 80);
    Keyboard.dismiss();

    return () => {
      cancelado = true;
      clearTimeout(respaldo);
    };
  }, [visible, translateY, backdropOpacity]);

  const handleClose = useCallback(() => {
    Keyboard.dismiss();
    onClose();
  }, [onClose]);

  if (!mounted) return null;

  return (
    // zIndex: tiene que quedar por encima de cualquier tarjeta flotante de la
    // pantalla (ej. el aviso de instalar la app).
    <View style={[StyleSheet.absoluteFill, styles.capa]} pointerEvents="box-none">
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: backdropOpacity }]}>
        <Pressable
          style={styles.backdrop}
          onPress={handleClose}
          accessibilityLabel="Cerrar"
        />
      </Animated.View>

      <Animated.View
        testID="bottom-sheet"
        style={[
          styles.sheet,
          {
            transform: [{ translateY: Animated.add(translateY, desplazamientoTeclado) }],
            maxHeight: (alto - alturaTeclado) * 0.85,
          },
        ]}
      >
        <View style={styles.handleContainer}>
          <View style={styles.handle} />
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          bounces={false}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        >
          {title ? <Text style={styles.title}>{title}</Text> : null}
          {children}
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  capa: {
    zIndex: 30,
  },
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
