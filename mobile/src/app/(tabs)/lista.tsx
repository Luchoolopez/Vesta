import { useMemo, useState } from 'react';
import { ActivityIndicator, LayoutAnimation, Pressable, RefreshControl, ScrollView, Share, StyleSheet, View } from 'react-native';
import { ChevronDown, ChevronUp, Share2, Trash2 } from 'lucide-react-native';
import { AddManualSheet, type AddManualValues } from '@/components/shopping/AddManualSheet';
import { ConfirmPurchaseSheet } from '@/components/shopping/ConfirmPurchaseSheet';
import { ShoppingItemCard } from '@/components/shopping/ShoppingItemCard';
import { ConfirmDialog, Fab, Screen, Text } from '@/components/ui';
import {
  useAddShoppingItem,
  useClearPurchased,
  usePurchaseShoppingItem,
  useShopping,
  useToggleShoppingItem,
} from '@/hooks/useShopping';
import { ApiError } from '@/api/client';
import type { ShoppingItem } from '@/api/shopping.api';
import { colors, fonts, fontSizes, radii, sizes, spacing } from '@/theme';

/** Ítems sin ubicación (ni propia ni heredada del producto). */
const SIN_UBICACION = 'Otros';

function groupByLocation(items: ShoppingItem[]): [string, ShoppingItem[]][] {
  const groups = new Map<string, ShoppingItem[]>();
  for (const item of items) {
    // Los manuales traen ubicación propia; los automáticos la heredan del producto.
    const key = item.location?.nombre ?? item.product?.location?.nombre ?? SIN_UBICACION;
    const list = groups.get(key);
    if (list) list.push(item);
    else groups.set(key, [item]);
  }
  // "Otros" siempre al final; el resto alfabético.
  return [...groups.entries()].sort(([a], [b]) => {
    if (a === SIN_UBICACION) return 1;
    if (b === SIN_UBICACION) return -1;
    return a.localeCompare(b);
  });
}

export default function Lista() {
  const shopping = useShopping();
  const toggle = useToggleShoppingItem();
  const addItem = useAddShoppingItem();
  const purchase = usePurchaseShoppingItem();
  const clearPurchased = useClearPurchased();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  /** Ítem a confirmar como comprado (abre la hoja de reposición). */
  const [confirming, setConfirming] = useState<ShoppingItem | null>(null);
  const [purchasedOpen, setPurchasedOpen] = useState(true);
  const [clearOpen, setClearOpen] = useState(false);

  /**
   * Tildar pide confirmación para poder reponer el stock. Destildar (o un ítem
   * sin producto, que no tiene stock que reponer) se resuelve directo.
   */
  const onToggleItem = (item: ShoppingItem) => {
    if (item.comprado || !item.product) {
      toggle.mutate({ id: item.id, comprado: !item.comprado });
      return;
    }
    setConfirming(item);
  };

  const onConfirmPurchase = async (cantidad: number, reponer: boolean) => {
    if (!confirming) return;
    await purchase.mutateAsync({ id: confirming.id, cantidad, reponer });
    setConfirming(null);
  };

  const onAdd = async (values: AddManualValues) => {
    setAddError(null);
    try {
      await addItem.mutateAsync(values);
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setSheetOpen(false);
    } catch (err) {
      setAddError(err instanceof ApiError ? err.message : 'No pudimos agregar el producto');
    }
  };

  const items = useMemo(() => shopping.data ?? [], [shopping.data]);
  const pendientes = useMemo(() => items.filter((i) => !i.comprado), [items]);
  const comprados = useMemo(() => items.filter((i) => i.comprado), [items]);
  // Los pendientes se agrupan por ubicación (así se recorre el súper);
  // los comprados van todos juntos en su propia sección.
  const grupos = useMemo(() => groupByLocation(pendientes), [pendientes]);

  const onClearPurchased = async () => {
    await clearPurchased.mutateAsync();
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setClearOpen(false);
  };

  const onShare = async () => {
    if (pendientes.length === 0) return;
    const lineas = pendientes.map((i) => `• ${i.nombre} — ${i.cantidad} ${i.product?.unidad ?? ''}`.trim());
    await Share.share({ message: `Lista de compras\n\n${lineas.join('\n')}` });
  };

  return (
    <Screen edges={['top']}>
      <View style={styles.header}>
        <View style={styles.titleBlock}>
          <Text variant="title">Lista de compras</Text>
          {pendientes.length > 0 ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {pendientes.length} {pendientes.length === 1 ? 'faltante' : 'faltantes'}
              </Text>
            </View>
          ) : null}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Compartir lista"
          onPress={onShare}
          disabled={pendientes.length === 0}
          style={({ pressed }) => [
            styles.shareBtn,
            pendientes.length === 0 && styles.shareDisabled,
            pressed && styles.pressed,
          ]}
        >
          <Share2 size={sizes.iconMd} color={colors.text} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={shopping.isRefetching && !shopping.isLoading}
            onRefresh={() => void shopping.refetch()}
            tintColor={colors.brand}
          />
        }
      >
        {shopping.isLoading ? (
          <ActivityIndicator color={colors.brand} style={styles.loader} />
        ) : items.length === 0 ? (
          <Text variant="caption" style={styles.empty}>
            No te falta nada por ahora. Cuando un producto baje de su mínimo, aparece acá solo.
          </Text>
        ) : (
          <>
            {grupos.map(([ubicacion, delGrupo]) => (
              <View key={ubicacion} style={styles.section}>
                <Text style={styles.sectionTitle}>{ubicacion}</Text>
                {delGrupo.map((item) => (
                  <ShoppingItemCard
                    key={item.id}
                    item={item}
                    onToggle={() => {
                      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                      onToggleItem(item);
                    }}
                  />
                ))}
              </View>
            ))}

            {comprados.length > 0 ? (
              <View style={styles.section}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Mostrar u ocultar comprados"
                  accessibilityState={{ expanded: purchasedOpen }}
                  onPress={() => {
                    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                    setPurchasedOpen((o) => !o);
                  }}
                  style={styles.purchasedHeader}
                >
                  <View style={styles.purchasedTitleBlock}>
                    <Text style={styles.purchasedTitle}>Comprados</Text>
                    <View style={styles.countBadge}>
                      <Text style={styles.countBadgeText}>{comprados.length}</Text>
                    </View>
                  </View>
                  {purchasedOpen ? (
                    <ChevronUp size={sizes.iconSm} color={colors.textSubtle} />
                  ) : (
                    <ChevronDown size={sizes.iconSm} color={colors.textSubtle} />
                  )}
                </Pressable>

                {purchasedOpen ? (
                  <>
                    {comprados.map((item) => (
                      <ShoppingItemCard
                        key={item.id}
                        item={item}
                        onToggle={() => {
                          LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                          onToggleItem(item);
                        }}
                      />
                    ))}

                    <Pressable
                      accessibilityRole="button"
                      onPress={() => setClearOpen(true)}
                      style={({ pressed }) => [styles.clearAction, pressed && styles.pressed]}
                    >
                      <Text style={styles.clearLabel}>Vaciar comprados</Text>
                    </Pressable>
                  </>
                ) : null}
              </View>
            ) : null}
          </>
        )}
      </ScrollView>

      <View style={styles.fab}>
        <Fab accessibilityLabel="Agregar a la lista" onPress={() => setSheetOpen(true)} />
      </View>

      <AddManualSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        onSubmit={onAdd}
        saving={addItem.isPending}
        error={addError}
      />

      <ConfirmPurchaseSheet
        item={confirming}
        onClose={() => setConfirming(null)}
        onConfirm={onConfirmPurchase}
        saving={purchase.isPending}
      />

      <ConfirmDialog
        visible={clearOpen}
        destructive
        icon={<Trash2 size={sizes.iconLg} color={colors.danger} />}
        title={`¿Eliminar ${comprados.length} ${comprados.length === 1 ? 'ítem comprado' : 'ítems comprados'}?`}
        message="Esta acción limpiará permanentemente tu lista de los productos que ya compraste."
        loading={clearPurchased.isPending}
        onConfirm={onClearPurchased}
        onCancel={() => setClearOpen(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.screen,
    paddingVertical: spacing.xl,
    gap: spacing.xl,
  },
  titleBlock: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  badge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    backgroundColor: colors.brandSoft,
    borderRadius: radii.xl,
  },
  badgeText: {
    fontFamily: fonts.bodyBold,
    fontSize: fontSizes.badge,
    color: colors.brand,
  },
  shareBtn: {
    width: sizes.avatar,
    height: sizes.avatar,
    borderRadius: sizes.avatar / 2,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareDisabled: {
    opacity: 0.4,
  },
  pressed: {
    opacity: 0.7,
  },
  content: {
    paddingHorizontal: spacing.screen,
    paddingVertical: spacing.xl,
    // Aire para que el FAB no tape la última tarjeta.
    paddingBottom: 96,
    gap: spacing['4xl'],
  },
  fab: {
    position: 'absolute',
    right: spacing.screen,
    bottom: spacing.screen,
  },
  section: {
    gap: spacing.lg,
  },
  sectionTitle: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.md,
    color: colors.textMuted,
  },
  purchasedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.md,
  },
  purchasedTitleBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  purchasedTitle: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.md,
    color: colors.textSubtle,
  },
  countBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    backgroundColor: colors.border,
    borderRadius: radii.md,
  },
  countBadgeText: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.tab,
    color: colors.textMuted,
  },
  clearAction: {
    alignItems: 'center',
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
  },
  clearLabel: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.sm,
    color: colors.danger,
  },
  loader: {
    marginTop: spacing['5xl'],
  },
  empty: {
    textAlign: 'center',
    marginTop: spacing['5xl'],
  },
});
