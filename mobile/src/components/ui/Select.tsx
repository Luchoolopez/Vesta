import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, View } from 'react-native';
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

/** Duración de la apertura; el cierre va un poco más rápido. */
const DURACION_APERTURA = 220;
const DURACION_CIERRE = 160;

/**
 * Desplegable con la lista de opciones en línea (se expande debajo del campo).
 *
 * Se expande en el flujo del formulario en vez de abrir una hoja: el Select vive
 * dentro de un ScrollView, donde una capa absoluta quedaría recortada, y así se
 * evita superponer una hoja sobre otra cuando el formulario ya está en una.
 *
 * La lista se despliega con una animación de alto + opacidad, y la flecha
 * acompaña rotando. Para poder animar el alto hace falta conocerlo: las opciones
 * se miden con `onLayout` en una capa absoluta (que no queda limitada por el
 * contenedor) y el contenedor recorta lo que sobra mientras crece.
 */
export function Select<T extends string | number>({
  label,
  value,
  options,
  onChange,
  placeholder = 'Elegir…',
}: SelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [altoOpciones, setAltoOpciones] = useState(0);
  const selected = options.find((o) => o.value === value);

  // `height` no funciona con el driver nativo, así que esta animación va por JS.
  const progreso = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progreso, {
      toValue: open ? 1 : 0,
      duration: open ? DURACION_APERTURA : DURACION_CIERRE,
      easing: open ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [open, progreso]);

  const alto = progreso.interpolate({ inputRange: [0, 1], outputRange: [0, altoOpciones] });
  const rotacion = progreso.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });

  return (
    <View style={styles.container}>
      <Field label={label} onPress={() => setOpen((o) => !o)}>
        <View style={styles.selected}>
          {selected?.icon}
          <Text style={selected ? styles.text : styles.placeholder} numberOfLines={1}>
            {selected?.label ?? placeholder}
          </Text>
        </View>
        <Animated.View style={{ transform: [{ rotate: rotacion }] }}>
          <ChevronDown size={sizes.iconSm} color={colors.textMuted} />
        </Animated.View>
      </Field>

      <Animated.View
        style={[styles.contenedorOpciones, { height: alto, opacity: progreso }]}
        // Cerrado no tiene que interceptar toques aunque siga montado.
        pointerEvents={open ? 'auto' : 'none'}
      >
        <View
          style={styles.opciones}
          onLayout={(e) => setAltoOpciones(e.nativeEvent.layout.height)}
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <Pressable
                key={String(opt.value)}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                // Cerrado queda fuera del recorrido del lector de pantalla.
                accessibilityElementsHidden={!open}
                importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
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
      </Animated.View>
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
  contenedorOpciones: {
    overflow: 'hidden',
  },
  opciones: {
    // Absoluta para que se mida a su alto natural: dentro del contenedor
    // animado quedaría limitada por el alto que estamos animando.
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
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
