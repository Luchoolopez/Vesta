import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  LayoutAnimation,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  View,
} from 'react-native';
import { Plus, Share2, ShoppingBag, Trash2 } from 'lucide-react-native';
import { AddManualSheet, type AddManualValues } from '@/components/shopping/AddManualSheet';
import { ConfirmPurchaseSheet } from '@/components/shopping/ConfirmPurchaseSheet';
import { ListNameSheet } from '@/components/shopping/ListNameSheet';
import { PickListSheet } from '@/components/shopping/PickListSheet';
import { ShoppingListCard } from '@/components/shopping/ShoppingListCard';
import { SuggestionsCard } from '@/components/shopping/SuggestionsCard';
import { BottomSheet, ConfirmDialog, EmptyState, Screen, Text } from '@/components/ui';
import {
  useAddShoppingItem,
  useCopySuggestion,
  useCreateList,
  usePurchaseShoppingItem,
  useRemoveList,
  useRenameList,
  useShoppingLists,
  useSuggestions,
  useToggleShoppingItem,
} from '@/hooks/useShopping';
import { ApiError } from '@/api/client';
import type { ShoppingItem, ShoppingList, Sugerencia } from '@/api/shopping.api';
import { colors, fonts, fontSizes, radii, sizes, spacing } from '@/theme';

/** La tarjeta de sugerencias no es una lista, así que necesita su propia key. */
const SUGERENCIAS = 'sugerencias';

export default function Lista() {
  const lists = useShoppingLists();
  const suggestions = useSuggestions();

  const createList = useCreateList();
  const renameList = useRenameList();
  const removeList = useRemoveList();
  const addItem = useAddShoppingItem();
  const toggle = useToggleShoppingItem();
  const purchase = usePurchaseShoppingItem();
  const copySuggestion = useCopySuggestion();

  // Arranca con las sugerencias abiertas: es lo que se mira primero.
  const [expanded, setExpanded] = useState<Set<string | number>>(new Set([SUGERENCIAS]));
  const [nameSheetOpen, setNameSheetOpen] = useState(false);
  const [renombrando, setRenombrando] = useState<ShoppingList | null>(null);
  const [opciones, setOpciones] = useState<ShoppingList | null>(null);
  const [aBorrar, setABorrar] = useState<ShoppingList | null>(null);
  const [agregandoA, setAgregandoA] = useState<ShoppingList | null>(null);
  const [mandandoALista, setMandandoALista] = useState<Sugerencia | null>(null);
  const [confirming, setConfirming] = useState<ShoppingItem | null>(null);
  const [error, setError] = useState<string | null>(null);

  const listas = useMemo(() => lists.data ?? [], [lists.data]);
  const sugerencias = useMemo(() => suggestions.data ?? [], [suggestions.data]);

  /** Todo lo pendiente de todas las listas: alimenta el badge y el compartir. */
  const pendientes = useMemo(
    () => listas.flatMap((l) => l.items.filter((i) => !i.comprado)),
    [listas],
  );

  const itemsPorId = useMemo(() => {
    const map = new Map<number, ShoppingItem>();
    for (const lista of listas) for (const item of lista.items) map.set(item.id, item);
    return map;
  }, [listas]);

  const toggleExpanded = (key: string | number) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  /**
   * Tildar pide confirmación para poder reponer el stock. Destildar (o un ítem
   * sin producto, que no tiene stock que reponer) se resuelve directo.
   */
  const onToggleItem = (itemId: number) => {
    const item = itemsPorId.get(itemId);
    if (!item) return;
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

  const onSubmitName = async (nombre: string) => {
    setError(null);
    try {
      if (renombrando) {
        await renameList.mutateAsync({ id: renombrando.id, nombre });
      } else {
        const creada = await createList.mutateAsync(nombre);
        // Una lista recién creada se abre sola: si no, queda vacía y colapsada.
        setExpanded((prev) => new Set(prev).add(creada.id));
      }
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setNameSheetOpen(false);
      setRenombrando(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos guardar la lista');
    }
  };

  const onAddItem = async (values: AddManualValues) => {
    if (!agregandoA) return;
    setError(null);
    try {
      await addItem.mutateAsync({ listId: agregandoA.id, ...values });
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setAgregandoA(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos agregar el producto');
    }
  };

  const onPickList = async (listId: number) => {
    if (!mandandoALista) return;
    try {
      await copySuggestion.mutateAsync({
        listId,
        productId: mandandoALista.productId,
        cantidad: mandandoALista.cantidadSugerida,
      });
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setExpanded((prev) => new Set(prev).add(listId));
      setMandandoALista(null);
    } catch {
      setMandandoALista(null);
    }
  };

  const onRemoveList = async () => {
    if (!aBorrar) return;
    await removeList.mutateAsync(aBorrar.id);
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setABorrar(null);
  };

  const onShare = async () => {
    if (pendientes.length === 0) return;
    const bloques = listas
      .filter((l) => l.items.some((i) => !i.comprado))
      .map((l) => {
        const lineas = l.items
          .filter((i) => !i.comprado)
          .map((i) => `• ${i.nombre} — ${i.cantidad} ${i.product?.unidad ?? ''}`.trim());
        return `${l.nombre}\n${lineas.join('\n')}`;
      });
    await Share.share({ message: `Lista de compras\n\n${bloques.join('\n\n')}` });
  };

  const cargando = lists.isLoading || suggestions.isLoading;
  const refrescando =
    (lists.isRefetching && !lists.isLoading) ||
    (suggestions.isRefetching && !suggestions.isLoading);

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
            refreshing={refrescando}
            onRefresh={() => {
              void lists.refetch();
              void suggestions.refetch();
            }}
            tintColor={colors.brand}
          />
        }
      >
        <View style={styles.listsHeader}>
          <Text style={styles.listsTitle}>Mis Listas</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Crear lista"
            onPress={() => {
              setRenombrando(null);
              setError(null);
              setNameSheetOpen(true);
            }}
            style={({ pressed }) => [styles.addListBtn, pressed && styles.pressed]}
          >
            <Plus size={sizes.iconMd} color={colors.textOnBrand} />
          </Pressable>
        </View>

        {cargando ? (
          <ActivityIndicator color={colors.brand} style={styles.loader} />
        ) : (
          <View style={styles.cards}>
            {/* Las sugerencias van primero: son lo que el hogar necesita ya. */}
            {sugerencias.length > 0 ? (
              <SuggestionsCard
                suggestions={sugerencias}
                expanded={expanded.has(SUGERENCIAS)}
                onToggleExpand={() => toggleExpanded(SUGERENCIAS)}
                onAddToList={setMandandoALista}
              />
            ) : null}

            {listas.length === 0 ? (
              <EmptyState
                icon={<ShoppingBag size={50} color={colors.brand} />}
                title="No tenés listas todavía"
                message="Creá tu primera lista de compras tocando el botón +"
              />
            ) : (
              listas.map((list) => (
                <ShoppingListCard
                  key={list.id}
                  list={list}
                  expanded={expanded.has(list.id)}
                  onToggleExpand={() => toggleExpanded(list.id)}
                  onToggleItem={onToggleItem}
                  onAddProduct={() => {
                    setError(null);
                    setAgregandoA(list);
                  }}
                  onOptions={() => setOpciones(list)}
                />
              ))
            )}
          </View>
        )}
      </ScrollView>

      <ListNameSheet
        visible={nameSheetOpen}
        initialName={renombrando?.nombre ?? ''}
        onClose={() => {
          setNameSheetOpen(false);
          setRenombrando(null);
        }}
        onSubmit={onSubmitName}
        saving={createList.isPending || renameList.isPending}
        error={error}
      />

      <AddManualSheet
        visible={agregandoA !== null}
        onClose={() => setAgregandoA(null)}
        onSubmit={onAddItem}
        saving={addItem.isPending}
        error={error}
      />

      <PickListSheet
        sugerencia={mandandoALista}
        lists={listas}
        onClose={() => setMandandoALista(null)}
        onPick={onPickList}
        onCreateList={() => {
          setMandandoALista(null);
          setRenombrando(null);
          setError(null);
          setNameSheetOpen(true);
        }}
        saving={copySuggestion.isPending}
      />

      <ConfirmPurchaseSheet
        item={confirming}
        onClose={() => setConfirming(null)}
        onConfirm={onConfirmPurchase}
        saving={purchase.isPending}
      />

      {/* Menú de la lista tocando "⋯" */}
      <BottomSheet
        visible={opciones !== null}
        onClose={() => setOpciones(null)}
        title={opciones?.nombre}
      >
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setRenombrando(opciones);
            setOpciones(null);
            setError(null);
            setNameSheetOpen(true);
          }}
          style={({ pressed }) => [styles.menuItem, pressed && styles.pressed]}
        >
          <Text variant="body">Renombrar lista</Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setABorrar(opciones);
            setOpciones(null);
          }}
          style={({ pressed }) => [styles.menuItem, pressed && styles.pressed]}
        >
          <Text variant="body" color={colors.danger}>
            Eliminar lista
          </Text>
        </Pressable>
      </BottomSheet>

      <ConfirmDialog
        visible={aBorrar !== null}
        destructive
        icon={<Trash2 size={sizes.iconLg} color={colors.danger} />}
        title={`¿Eliminar "${aBorrar?.nombre}"?`}
        message="Se borrará la lista con todos sus productos. Tu despensa no se toca."
        loading={removeList.isPending}
        onConfirm={onRemoveList}
        onCancel={() => setABorrar(null)}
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
    paddingBottom: spacing['5xl'],
    gap: spacing['4xl'],
  },
  listsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.xl,
  },
  listsTitle: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.md,
    color: colors.textMuted,
  },
  addListBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cards: {
    gap: spacing.xl,
  },
  loader: {
    marginTop: spacing['5xl'],
  },
  menuItem: {
    paddingVertical: spacing.xl,
  },
});
