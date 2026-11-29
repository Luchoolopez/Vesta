import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Calendar, Pencil, Trash2 } from 'lucide-react-native';
import {
  Badge,
  BottomSheet,
  Button,
  Field,
  LocationIcon,
  Screen,
  ScreenHeader,
  Select,
  Text,
} from '@/components/ui';
import { useLocations } from '@/hooks/useLocations';
import { fromIsoDate, maskDate, toIsoDate } from '@/utils/fecha';
import { useConfirmReceipt, useReceiptDraft } from '@/hooks/useReceipt';
import { ApiError } from '@/api/client';
import type { ItemDetectado } from '@/api/receipt.api';
import { colors, fonts, fontSizes, radii, sizes, spacing } from '@/theme';

export default function ReciboConfirmar() {
  const draft = useReceiptDraft();
  const confirmar = useConfirmReceipt();
  const locations = useLocations();

  /** Segunda línea de la fila: solo con lo que hay para decir. */
  const detalle = (item: ItemDetectado) =>
    [
      item.accion === 'reponer'
        ? `Tenés ${item.cantidadActual} · queda en ${(item.cantidadActual ?? 0) + item.cantidad}`
        : null,
      locations.data?.find((l) => l.id === item.locationId)?.nombre ?? null,
      item.fechaVencimiento ? `Vence ${fromIsoDate(item.fechaVencimiento)}` : null,
    ]
      .filter(Boolean)
      .join(' · ');

  const [items, setItems] = useState<ItemDetectado[]>(() => draft.get());
  const [editando, setEditando] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const volver = () => (router.canGoBack() ? router.back() : router.replace('/escanear'));

  const quitar = (indice: number) => setItems((prev) => prev.filter((_, i) => i !== indice));

  const guardarEdicion = (indice: number, cambios: CambiosItem) => {
    setItems((prev) =>
      prev.map((item, i) => (i === indice ? { ...item, ...cambios } : item)),
    );
    setEditando(null);
  };

  const onConfirmar = async () => {
    setError(null);
    try {
      const resultado = await confirmar.mutateAsync(items);
      router.replace({
        pathname: '/alacena',
        params: { recibo: `${resultado.repuestos + resultado.agregados}` },
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos guardar los productos');
    }
  };

  return (
    <Screen edges={['top']}>
      <ScreenHeader title="Productos detectados" onBack={volver} />

      <ScrollView contentContainerStyle={styles.contenido} showsVerticalScrollIndicator={false}>
        <Text style={styles.bajada}>Revisá los productos que la IA leyó de tu recibo</Text>

        {items.length === 0 ? (
          <Text variant="caption" style={styles.centrado}>
            Sacaste todos los productos de la lista. Volvé y sacá otra foto.
          </Text>
        ) : null}

        <View style={styles.lista}>
          {items.map((item, i) => (
            <View key={`${item.nombre}-${i}`} style={styles.item}>
              <View style={styles.itemIzquierda}>
                <Text style={styles.itemNombre}>{item.nombre}</Text>

                <View style={styles.itemMeta}>
                  <Text style={styles.itemCantidad}>
                    Cantidad: {item.cantidad} {item.unidad !== 'unidad' ? item.unidad : ''}
                  </Text>

                  {/* No está en el diseño, pero sin esto no se sabe si el producto
                      se suma a lo que ya había o si entra nuevo a la despensa. */}
                  <Badge
                    label={item.accion === 'reponer' ? 'Repone' : 'Nuevo'}
                    tone={item.accion === 'reponer' ? 'brand' : 'accent'}
                  />
                </View>

                {/* Lo que se corrigió tiene que verse en la fila; si no, no hay
                    forma de saber si el cambio quedó guardado. */}
                {detalle(item) ? <Text style={styles.itemAyuda}>{detalle(item)}</Text> : null}
              </View>

              <View style={styles.itemAcciones}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Editar ${item.nombre}`}
                  onPress={() => setEditando(i)}
                  style={({ pressed }) => [styles.itemBoton, pressed && styles.pressed]}
                >
                  <Pencil size={sizes.iconSm} color={colors.textSoft} />
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Quitar ${item.nombre}`}
                  onPress={() => quitar(i)}
                  style={({ pressed }) => [styles.itemBoton, pressed && styles.pressed]}
                >
                  <Trash2 size={sizes.iconSm} color={colors.textSoft} />
                </Pressable>
              </View>
            </View>
          ))}
        </View>

        {items.length > 0 ? (
          <View style={styles.resumen}>
            <Text style={styles.resumenLabel}>Total de productos</Text>
            <Text style={styles.resumenValor}>{items.length}</Text>
          </View>
        ) : null}

        {error ? (
          <Text variant="caption" color={colors.danger} style={styles.centrado}>
            {error}
          </Text>
        ) : null}

        <View style={styles.acciones}>
          <Button
            title="Confirmar y agregar"
            loading={confirmar.isPending}
            disabled={items.length === 0}
            onPress={() => void onConfirmar()}
          />
        </View>
      </ScrollView>

      <EditarItem
        item={editando !== null ? items[editando] : null}
        onClose={() => setEditando(null)}
        onSave={(cambios) => editando !== null && guardarEdicion(editando, cambios)}
      />
    </Screen>
  );
}

/** Lo que se puede corregir de un producto antes de confirmarlo. */
type CambiosItem = {
  nombre: string;
  cantidad: number;
  locationId: number | null;
  fechaVencimiento: string | null;
};

/**
 * Hoja para corregir un producto leído del ticket.
 *
 * Tiene los mismos campos que el formulario de producto **menos el mínimo
 * deseado**: eso es una preferencia del hogar, no algo que salga de una compra.
 */
function EditarItem({
  item,
  onClose,
  onSave,
}: {
  item: ItemDetectado | null;
  onClose: () => void;
  onSave: (cambios: CambiosItem) => void;
}) {
  const locations = useLocations();

  const [nombre, setNombre] = useState('');
  const [cantidad, setCantidad] = useState('');
  const [locationId, setLocationId] = useState<number | null>(null);
  const [vencimiento, setVencimiento] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Al abrir precarga el ítem: la hoja no se desmonta entre usos (mismo patrón
  // que LocationSheet).
  useEffect(() => {
    if (!item) return;
    setNombre(item.nombre);
    setCantidad(String(item.cantidad));
    setLocationId(item.locationId);
    setVencimiento(fromIsoDate(item.fechaVencimiento));
    setError(null);
  }, [item]);

  const guardar = () => {
    const numero = Number(cantidad.replace(',', '.'));
    if (!nombre.trim()) {
      setError('El nombre no puede quedar vacío');
      return;
    }
    if (!Number.isFinite(numero) || numero <= 0) {
      setError('La cantidad tiene que ser mayor a 0');
      return;
    }
    // El campo es opcional, pero si escribió algo tiene que estar completo.
    if (vencimiento && !toIsoDate(vencimiento)) {
      setError('Fecha incompleta o inválida (DD/MM/AAAA)');
      return;
    }

    onSave({
      nombre: nombre.trim(),
      cantidad: numero,
      locationId,
      fechaVencimiento: vencimiento ? toIsoDate(vencimiento) : null,
    });
  };

  return (
    <BottomSheet visible={item !== null} onClose={onClose} title="Corregir producto">
      {item ? (
        <View style={styles.hoja}>
          <Field label="Nombre del producto">
            <TextInput
              style={styles.campo}
              value={nombre}
              onChangeText={setNombre}
              placeholder="Leche entera 1L"
              placeholderTextColor={colors.textSubtle}
            />
          </Field>

          <Select
            label="Ubicación"
            value={locationId}
            onChange={setLocationId}
            placeholder="Elegir ubicación…"
            options={(locations.data ?? []).map((loc) => ({
              value: loc.id,
              label: loc.nombre,
              icon: <LocationIcon name={loc.icono} size={sizes.iconSm} />,
            }))}
          />

          <Field label={`Cantidad actual${item.unidad !== 'unidad' ? ` (${item.unidad})` : ''}`}>
            <TextInput
              style={styles.campo}
              value={cantidad}
              onChangeText={setCantidad}
              keyboardType="decimal-pad"
            />
          </Field>

          <Field label="Fecha de caducidad (opcional)">
            <TextInput
              style={styles.campo}
              value={vencimiento}
              onChangeText={(t) => setVencimiento(maskDate(t))}
              placeholder="DD/MM/AAAA"
              placeholderTextColor={colors.textSubtle}
              keyboardType="number-pad"
              maxLength={10}
            />
            <Calendar size={sizes.iconMd} color={colors.textMuted} />
          </Field>

          {error ? (
            <Text variant="caption" color={colors.danger}>
              {error}
            </Text>
          ) : null}

          <Button title="Guardar" onPress={guardar} />
        </View>
      ) : null}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  contenido: {
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.xl,
    paddingBottom: spacing['5xl'],
    gap: spacing['4xl'],
  },
  bajada: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.chip,
    lineHeight: fontSizes.chip * 1.4,
    color: colors.textSoft,
  },
  lista: {
    gap: spacing.xl,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.input,
    padding: spacing['3xl'],
    gap: spacing.xl,
  },
  itemIzquierda: {
    flex: 1,
    gap: spacing.xs,
  },
  itemNombre: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.base,
    color: colors.text,
  },
  itemMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flexWrap: 'wrap',
  },
  itemCantidad: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.chip,
    color: colors.textSoft,
  },
  itemAyuda: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.badge,
    color: colors.textSubtle,
  },
  itemAcciones: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  itemBoton: {
    width: sizes.iconBox,
    height: sizes.iconBox,
    borderRadius: radii.pill,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resumen: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.input,
    padding: spacing['3xl'],
  },
  resumenLabel: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.chip,
    color: colors.textSoft,
  },
  resumenValor: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.chip,
    color: colors.text,
  },
  acciones: {
    gap: spacing.xl,
  },
  centrado: {
    textAlign: 'center',
  },
  hoja: {
    gap: spacing['3xl'],
  },
  campo: {
    flex: 1,
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.base,
    color: colors.text,
  },
  pressed: {
    opacity: 0.6,
  },
});
