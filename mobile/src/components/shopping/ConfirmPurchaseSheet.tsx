import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { RefreshCw } from 'lucide-react-native';
import { BottomSheet, Button, Stepper, Text } from '@/components/ui';
import type { ShoppingItem } from '@/api/shopping.api';
import { colors, fonts, fontSizes, radii, spacing } from '@/theme';

export type ConfirmPurchaseSheetProps = {
  /** Ítem que se está confirmando; null cierra la hoja. */
  item: ShoppingItem | null;
  onClose: () => void;
  onConfirm: (cantidad: number, reponer: boolean) => void;
  saving?: boolean;
};

/**
 * Confirma una compra y ofrece sumar lo comprado al stock de la despensa.
 * Es el cierre del ciclo: la lista se llenó sola cuando faltaba, y acá vuelve.
 */
export function ConfirmPurchaseSheet({
  item,
  onClose,
  onConfirm,
  saving = false,
}: ConfirmPurchaseSheetProps) {
  const [cantidad, setCantidad] = useState(1);

  // Al abrir con otro ítem, arranca con la cantidad sugerida.
  useEffect(() => {
    if (item) setCantidad(item.cantidad);
  }, [item]);

  if (!item) return null;

  const unidad = item.product?.unidad ?? '';
  const detalle = `${item.nombre} (${item.cantidad}${unidad ? ` ${unidad}` : ''})`;

  return (
    <BottomSheet visible onClose={onClose}>
      <View style={styles.illustration}>
        <RefreshCw size={28} color={colors.brand} />
      </View>

      <View style={styles.textGroup}>
        <Text style={styles.title}>¿Reponer en despensa?</Text>
        <Text style={styles.body}>
          Has comprado <Text style={styles.bodyStrong}>{detalle}</Text>. ¿Querés sumarlo al
          inventario de tu despensa automáticamente?
        </Text>
      </View>

      <View style={styles.adjust}>
        <Text style={styles.adjustLabel}>Cantidad real comprada:</Text>
        <Stepper value={cantidad} onChange={setCantidad} min={1} compact />
      </View>

      <View style={styles.actions}>
        <Button
          title={`Comprado y reponer (+${cantidad} stock)`}
          loading={saving}
          disabled={saving}
          onPress={() => onConfirm(cantidad, true)}
        />
        <Button
          title="Solo tachar (no sumar stock)"
          variant="secondary"
          disabled={saving}
          onPress={() => onConfirm(cantidad, false)}
        />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  illustration: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  textGroup: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  title: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.xl,
    color: colors.text,
    textAlign: 'center',
  },
  body: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.sm,
    color: colors.textMuted,
    textAlign: 'center',
  },
  bodyStrong: {
    fontFamily: fonts.bodyBold,
    color: colors.text,
  },
  adjust: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.xl,
    paddingHorizontal: spacing['3xl'],
    paddingVertical: spacing.md,
  },
  adjustLabel: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.sm,
    color: colors.textMuted,
  },
  actions: {
    gap: spacing.lg,
  },
});
