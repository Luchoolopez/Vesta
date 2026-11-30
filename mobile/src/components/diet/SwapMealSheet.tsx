import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Check, Clock, Shuffle, Archive } from 'lucide-react-native';
import { BottomSheet, Button, Text } from '@/components/ui';
import { useSwapMeal } from '@/hooks/useDiet';
import { ApiError } from '@/api/client';
import type { PreferenciaCambio } from '@/api/diet.api';
import { colors, fonts, fontSizes, radii, sizes, spacing } from '@/theme';

const OPCIONES: {
  value: PreferenciaCambio;
  label: string;
  detalle: string;
  Icono: typeof Shuffle;
}[] = [
  { value: 'distinta', label: 'Otra cosa', detalle: 'Un plato bien distinto', Icono: Shuffle },
  { value: 'rapida', label: 'Algo más rápido', detalle: 'Listo en 15 minutos o menos', Icono: Clock },
  {
    value: 'despensa',
    label: 'Con lo que tengo',
    detalle: 'Usando lo que hay en tu Alacena',
    Icono: Archive,
  },
];

export type SwapMealSheetProps = {
  visible: boolean;
  comidaId: number;
  titulo: string;
  onClose: () => void;
  /** Ya se reemplazó: la pantalla tiene que volver a pedir la receta. */
  onSwapped: () => void;
};

/**
 * Elegir qué tipo de reemplazo se quiere y pedírselo a la IA. La comida nueva
 * mantiene el día, el momento y las calorías: el resto de la semana no cambia.
 */
export function SwapMealSheet({ visible, comidaId, titulo, onClose, onSwapped }: SwapMealSheetProps) {
  const swap = useSwapMeal();
  const [preferencia, setPreferencia] = useState<PreferenciaCambio>('distinta');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) setError(null);
  }, [visible]);

  const buscar = async () => {
    setError(null);
    try {
      await swap.mutateAsync({ id: comidaId, preferencia });
      onSwapped();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos conectar con el servidor');
    }
  };

  return (
    <BottomSheet visible={visible} onClose={swap.isPending ? () => {} : onClose} title="Cambiar esta comida">
      <Text variant="caption">
        Reemplazamos «{titulo}» por otra opción con las mismas calorías, así el resto del día no
        cambia.
      </Text>

      <View style={styles.opciones}>
        {OPCIONES.map(({ value, label, detalle, Icono }) => {
          const sel = preferencia === value;
          return (
            <Pressable
              key={value}
              accessibilityRole="radio"
              accessibilityState={{ selected: sel }}
              onPress={() => setPreferencia(value)}
              style={[styles.opcion, sel && styles.opcionSel]}
            >
              <Icono size={sizes.iconMd} color={colors.brand} />
              <View style={styles.flex}>
                <Text style={styles.label}>{label}</Text>
                <Text style={styles.detalle}>{detalle}</Text>
              </View>
              <View style={[styles.radio, sel && styles.radioSel]}>
                {sel ? <Check size={12} color={colors.textOnBrand} strokeWidth={3} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>

      {error ? (
        <Text variant="caption" color={colors.danger}>
          {error}
        </Text>
      ) : null}

      <Button
        title={swap.isPending ? 'Buscando otra comida…' : 'Buscar otra opción'}
        loading={swap.isPending}
        onPress={() => void buscar()}
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  opciones: {
    gap: spacing.md,
  },
  opcion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
    padding: spacing.xl,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1.5,
    borderColor: colors.surfaceMuted,
    borderRadius: radii.xl,
  },
  opcionSel: {
    backgroundColor: colors.brandSoft,
    borderColor: colors.brand,
  },
  flex: {
    flex: 1,
    gap: spacing.xxs,
  },
  label: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.sm,
    color: colors.text,
  },
  detalle: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.badge,
    color: colors.textSoft,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.brandBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSel: {
    backgroundColor: colors.brand,
    borderColor: colors.brand,
  },
});
