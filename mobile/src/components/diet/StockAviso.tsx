import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Archive, TriangleAlert, X } from 'lucide-react-native';
import { Text } from '@/components/ui';
import type { MovimientoStock } from '@/api/diet.api';
import { mensajeStock } from '@/utils/dieta';
import { colors, fonts, fontSizes, radii, sizes, spacing } from '@/theme';

/** Se va solo: es una confirmación, no algo que haya que decidir. */
const DURACION_MS = 9000;

export type StockAvisoProps = {
  movimiento: MovimientoStock | null;
  onClose: () => void;
};

/**
 * Cuenta qué se movió en la Alacena al marcar una comida como hecha ("Descontamos
 * 2 huevos…") y qué conviene revisar a mano. Sin esto el descuento sería
 * invisible y la persona no entendería por qué cambió su stock.
 */
export function StockAviso({ movimiento, onClose }: StockAvisoProps) {
  const mensaje = movimiento ? mensajeStock(movimiento) : null;

  useEffect(() => {
    if (!mensaje) return;
    const id = setTimeout(onClose, DURACION_MS);
    return () => clearTimeout(id);
  }, [mensaje, onClose]);

  if (!mensaje) return null;

  return (
    <View style={styles.card} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <View style={styles.fila}>
        <Archive size={sizes.iconMd} color={colors.brand} />
        <Text style={styles.texto}>{mensaje.texto}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Cerrar aviso" onPress={onClose} hitSlop={10}>
          <X size={sizes.iconSm} color={colors.textSoft} />
        </Pressable>
      </View>

      {mensaje.revisar ? (
        <View style={styles.revisar}>
          <TriangleAlert size={sizes.iconSm} color={colors.warning} />
          <Text style={styles.revisarTexto}>{mensaje.revisar}</Text>
        </View>
      ) : null}

      <Pressable
        accessibilityRole="link"
        onPress={() => {
          onClose();
          router.push('/alacena');
        }}
      >
        <Text style={styles.link}>Ver mi Alacena</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.lg,
    padding: spacing['3xl'],
    backgroundColor: colors.brandSoft,
    borderRadius: radii.button,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.lg,
  },
  texto: {
    flex: 1,
    fontFamily: fonts.bodyMedium,
    fontSize: fontSizes.chip,
    lineHeight: fontSizes.chip * 1.4,
    color: colors.text,
  },
  revisar: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.warningSoft,
    borderRadius: radii.lg,
  },
  revisarTexto: {
    flex: 1,
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.badge,
    lineHeight: fontSizes.badge * 1.4,
    color: colors.text,
  },
  link: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.chip,
    color: colors.brand,
    textDecorationLine: 'underline',
  },
});
