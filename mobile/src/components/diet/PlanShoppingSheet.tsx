import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { BottomSheet, Button, Checkbox, Chip, Text } from '@/components/ui';
import { usePlanShopping, useAddPlanShopping } from '@/hooks/useDiet';
import { useCreateList, useShoppingLists } from '@/hooks/useShopping';
import { ApiError } from '@/api/client';
import { personas } from '@/utils/dieta';
import { colors, fonts, fontSizes, radii, spacing } from '@/theme';

/** Nombre de la lista que se crea si el hogar todavía no tiene ninguna. */
const LISTA_NUEVA = 'Plan semanal';

export type PlanShoppingSheetProps = {
  visible: boolean;
  onClose: () => void;
  /** Avisa cuántos se agregaron y a qué lista, para mostrar la confirmación. */
  onAdded: (agregados: number, lista: string) => void;
};

/**
 * Lo que falta comprar para la semana, listo para mandar a una lista.
 *
 * Arranca con todo tildado menos lo que ya está anotado: el caso común es
 * "agregá todo" y destildar lo que no hace falta.
 */
export function PlanShoppingSheet({ visible, onClose, onAdded }: PlanShoppingSheetProps) {
  const shopping = usePlanShopping(visible);
  const lists = useShoppingLists();
  const add = useAddPlanShopping();
  const createList = useCreateList();

  const faltantes = useMemo(() => shopping.data?.faltantes ?? [], [shopping.data]);
  const [elegidos, setElegidos] = useState<Set<string>>(new Set());
  const [listId, setListId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Cada vez que se abre (o llegan datos nuevos) se vuelve a tildar todo.
  useEffect(() => {
    if (!visible) return;
    setElegidos(new Set(faltantes.filter((f) => !f.enLista).map((f) => f.textoLista)));
    setError(null);
  }, [visible, faltantes]);

  const listas = lists.data ?? [];
  const listaElegida = listas.find((l) => l.id === listId) ?? listas[0] ?? null;
  const pendientes = faltantes.filter((f) => !f.enLista);

  const toggle = (texto: string) =>
    setElegidos((prev) => {
      const next = new Set(prev);
      if (next.has(texto)) next.delete(texto);
      else next.add(texto);
      return next;
    });

  const onConfirm = async () => {
    setError(null);
    try {
      const destino = listaElegida ?? (await createList.mutateAsync(LISTA_NUEVA));
      const r = await add.mutateAsync({ listId: destino.id, nombres: [...elegidos] });
      onAdded(r.agregados, r.lista.nombre);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos conectar con el servidor');
    }
  };

  const guardando = add.isPending || createList.isPending;

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Qué comprar para tu semana">
      {shopping.isLoading ? (
        <ActivityIndicator color={colors.brand} style={styles.loader} />
      ) : faltantes.length === 0 ? (
        <Text variant="caption">
          Tenés en tu despensa todo lo que necesita el plan. ¡No hace falta ir al súper!
        </Text>
      ) : (
        <>
          <Text variant="caption">
            Comparamos los ingredientes de los 7 días con tu despensa. Estas son las cantidades
            totales de la semana
            {(shopping.data?.porciones ?? 1) > 1
              ? `, para ${personas(shopping.data!.porciones)}`
              : ''}
            .
          </Text>

          <View style={styles.items}>
            {faltantes.map((f) => (
              <View key={f.textoLista} style={[styles.item, f.enLista && styles.itemEnLista]}>
                {f.enLista ? (
                  <View style={styles.itemTexto}>
                    <Text style={[styles.nombre, styles.nombreEnLista]}>{f.nombre}</Text>
                    <Text style={styles.detalle}>Ya está en tu lista de compras</Text>
                  </View>
                ) : (
                  <Checkbox
                    checked={elegidos.has(f.textoLista)}
                    onChange={() => toggle(f.textoLista)}
                    accessibilityLabel={`${f.nombre}, ${f.cantidadTexto}`}
                  >
                    <View style={styles.itemTexto}>
                      <Text style={styles.nombre}>{f.nombre}</Text>
                      <Text style={styles.detalle}>
                        {f.cantidadTexto} · en {f.comidas} {f.comidas === 1 ? 'comida' : 'comidas'}
                      </Text>
                    </View>
                  </Checkbox>
                )}
              </View>
            ))}
          </View>

          {pendientes.length > 0 ? (
            <>
              <Text style={styles.subtitulo}>¿A qué lista?</Text>
              {listas.length === 0 ? (
                <Text variant="caption">
                  Todavía no tenés listas: vamos a crear «{LISTA_NUEVA}».
                </Text>
              ) : (
                <View style={styles.chips}>
                  {listas.map((l) => (
                    <Chip
                      key={l.id}
                      label={l.nombre}
                      selected={l.id === listaElegida?.id}
                      onPress={() => setListId(l.id)}
                    />
                  ))}
                </View>
              )}

              {error ? (
                <Text variant="caption" color={colors.danger}>
                  {error}
                </Text>
              ) : null}

              <Button
                title={
                  elegidos.size === 0
                    ? 'Elegí qué agregar'
                    : `Agregar ${elegidos.size} a ${listaElegida?.nombre ?? LISTA_NUEVA}`
                }
                disabled={elegidos.size === 0}
                loading={guardando}
                onPress={() => void onConfirm()}
              />
            </>
          ) : null}
        </>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  loader: {
    marginVertical: spacing['4xl'],
  },
  items: {
    gap: spacing.md,
  },
  item: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.lg,
  },
  itemEnLista: {
    opacity: 0.6,
  },
  itemTexto: {
    flex: 1,
    gap: spacing.xxs,
  },
  nombre: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.sm,
    color: colors.text,
  },
  nombreEnLista: {
    textDecorationLine: 'line-through',
  },
  detalle: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.badge,
    color: colors.textSoft,
  },
  subtitulo: {
    fontFamily: fonts.headingSemibold,
    fontSize: fontSizes.md,
    color: colors.text,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
});
