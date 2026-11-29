import { useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Archive, Trash2 } from 'lucide-react-native';
import { LocationRow } from '@/components/pantry/LocationRow';
import { LocationSheet } from '@/components/pantry/LocationSheet';
import { PantryHeader } from '@/components/pantry/PantryHeader';
import { useHeaderScroll } from '@/hooks/useHeaderScroll';
import { PantryItemRow } from '@/components/pantry/PantryItemRow';
import { BottomSheet, Chip, ConfirmDialog, EmptyState, Fab, LocationIcon, Screen, SearchBar, Text } from '@/components/ui';
import { useAlerts } from '@/hooks/useAlerts';
import { useHousehold } from '@/hooks/useHousehold';
import {
  useCreateLocation,
  useDeleteLocation,
  useLocations,
  useUpdateLocation,
} from '@/hooks/useLocations';
import { usePantry } from '@/hooks/usePantry';
import { ApiError } from '@/api/client';
import type { IconoUbicacion, Location } from '@/api/location.api';
import { colors, fonts, fontSizes, radii, sizes, spacing } from '@/theme';

/** Alto del PantryHeader: saludo (2 líneas) + su padding vertical. */
const ALTO_HEADER_DESPENSA = 76;

/**
 * Despensa (pantry-home).
 *
 * Dos estados:
 * - Sin filtros → lista de ubicaciones con su contador (lo que muestra el diseño).
 * - Con búsqueda o ubicación elegida → productos de ese recorte.
 */
export default function PantryHome() {
  const { scrolled, scrollProps } = useHeaderScroll();
  const [search, setSearch] = useState('');
  const [locationId, setLocationId] = useState<number | null>(null);

  const household = useHousehold();
  const locations = useLocations();
  const alerts = useAlerts();

  const filtering = search.trim().length > 0 || locationId !== null;
  const pantry = usePantry(
    { search: search.trim() || undefined, locationId: locationId ?? undefined, limit: 50 },
    filtering,
  );

  // Alta / edición / borrado de ubicaciones
  const createLocation = useCreateLocation();
  const updateLocation = useUpdateLocation();
  const deleteLocation = useDeleteLocation();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editando, setEditando] = useState<Location | null>(null);
  const [opciones, setOpciones] = useState<Location | null>(null);
  const [aBorrar, setABorrar] = useState<Location | null>(null);
  const [errorUbicacion, setErrorUbicacion] = useState<string | null>(null);

  const refreshing =
    (locations.isRefetching && !locations.isLoading) || (pantry.isRefetching && !pantry.isLoading);

  const onRefresh = () => {
    void locations.refetch();
    if (filtering) void pantry.refetch();
  };

  const abrirNueva = () => {
    setEditando(null);
    setErrorUbicacion(null);
    setSheetOpen(true);
  };

  const guardarUbicacion = async (values: { nombre: string; icono: IconoUbicacion }) => {
    setErrorUbicacion(null);
    try {
      if (editando) {
        await updateLocation.mutateAsync({ id: editando.id, ...values });
      } else {
        await createLocation.mutateAsync(values);
      }
      setSheetOpen(false);
      setEditando(null);
    } catch (err) {
      setErrorUbicacion(err instanceof ApiError ? err.message : 'No pudimos guardar la ubicación');
    }
  };

  const borrarUbicacion = async () => {
    if (!aBorrar) return;
    await deleteLocation.mutateAsync(aBorrar.id);
    if (locationId === aBorrar.id) setLocationId(null);
    setABorrar(null);
  };

  return (
    <Screen edges={['top']}>
      <PantryHeader
        householdName={household.data?.nombre}
        alertCount={alerts.data?.alertas.length ?? 0}
        onAlerts={() => router.push('/alertas')}
        scrolled={scrolled}
      />

      <ScrollView
        {...scrollProps}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} />
        }
      >
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleBlock}>
            <Text style={styles.sectionTitle}>Mis Ubicaciones</Text>
            <Text style={styles.sectionSubtitle}>
              Organizá tus productos por donde los guardás
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Nueva ubicación"
            onPress={abrirNueva}
            style={({ pressed }) => [styles.addLocation, pressed && styles.pressed]}
          >
            <Text style={styles.addLocationText}>+</Text>
          </Pressable>
        </View>

        <SearchBar value={search} onChangeText={setSearch} />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          {locations.data?.map((loc) => {
            const selected = locationId === loc.id;
            return (
              <Chip
                key={loc.id}
                label={loc.nombre}
                selected={selected}
                onPress={() => setLocationId(selected ? null : loc.id)}
                icon={
                  <LocationIcon
                    name={loc.icono}
                    size={sizes.iconSm}
                    color={selected ? colors.textOnBrand : colors.text}
                  />
                }
              />
            );
          })}
        </ScrollView>

        {locations.isLoading ? (
          <ActivityIndicator color={colors.brand} style={styles.loader} />
        ) : filtering ? (
          <PantryList
            items={pantry.data?.data ?? []}
            loading={pantry.isLoading}
            onEdit={(id) =>
              router.push({ pathname: '/editar-producto', params: { pantryId: String(id) } })
            }
          />
        ) : (locations.data ?? []).length === 0 ? (
          <EmptyState
            icon={<Archive size={50} color={colors.brand} />}
            title="Tu despensa está vacía"
            message="Empezá agregando productos con el botón +"
          />
        ) : (
          <View style={styles.list}>
            {locations.data?.map((loc) => (
              <LocationRow
                key={loc.id}
                location={loc}
                onPress={() => setLocationId(loc.id)}
                onOptions={() => setOpciones(loc)}
              />
            ))}
          </View>
        )}
      </ScrollView>

      <View style={styles.fab}>
        <Fab
          accessibilityLabel="Agregar producto"
          onPress={() =>
            router.push({
              pathname: '/nuevo-producto',
              params: locationId ? { locationId: String(locationId) } : undefined,
            })
          }
        />
      </View>

      <LocationSheet
        visible={sheetOpen}
        location={editando}
        onClose={() => {
          setSheetOpen(false);
          setEditando(null);
        }}
        onSubmit={guardarUbicacion}
        saving={createLocation.isPending || updateLocation.isPending}
        error={errorUbicacion}
      />

      {/* Menú de la ubicación tocando "⋯" */}
      <BottomSheet
        visible={opciones !== null}
        onClose={() => setOpciones(null)}
        title={opciones?.nombre}
      >
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setEditando(opciones);
            setOpciones(null);
            setErrorUbicacion(null);
            setSheetOpen(true);
          }}
          style={({ pressed }) => [styles.menuItem, pressed && styles.pressed]}
        >
          <Text variant="body">Editar ubicación</Text>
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
            Eliminar ubicación
          </Text>
        </Pressable>
      </BottomSheet>

      <ConfirmDialog
        visible={aBorrar !== null}
        destructive
        icon={<Trash2 size={sizes.iconLg} color={colors.danger} />}
        title={`¿Eliminar ${aBorrar?.nombre}?`}
        message="Los productos que tenga quedan sin ubicación, no se borran."
        loading={deleteLocation.isPending}
        onConfirm={borrarUbicacion}
        onCancel={() => setABorrar(null)}
      />
    </Screen>
  );
}

function PantryList({
  items,
  loading,
  onEdit,
}: {
  items: import('@/api/pantry.api').PantryItem[];
  loading: boolean;
  onEdit: (id: number) => void;
}) {
  if (loading) return <ActivityIndicator color={colors.brand} style={styles.loader} />;

  if (items.length === 0) {
    return (
      <Text variant="caption" style={styles.empty}>
        No encontramos productos con ese criterio.
      </Text>
    );
  }

  return (
    <View style={styles.list}>
      {items.map((item) => (
        <PantryItemRow key={item.id} item={item} onEdit={() => onEdit(item.id)} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.screen,
    // El header flota por encima del scroll: hay que dejarle el lugar.
    paddingTop: ALTO_HEADER_DESPENSA + spacing.xl,
    // Aire para que el FAB no tape la última fila.
    paddingBottom: 96,
    gap: spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.xl,
  },
  sectionTitleBlock: {
    flex: 1,
    gap: spacing.xxs,
  },
  sectionTitle: {
    fontFamily: fonts.bodyBold,
    fontSize: fontSizes.base,
    color: colors.text,
  },
  sectionSubtitle: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.badge,
    color: colors.textSoft,
  },
  addLocation: {
    width: sizes.iconBox,
    height: sizes.iconBox,
    borderRadius: radii.button,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addLocationText: {
    fontFamily: fonts.bodyBold,
    fontSize: fontSizes.lg,
    color: colors.textOnBrand,
  },
  pressed: {
    opacity: 0.75,
  },
  chips: {
    gap: spacing.md,
    paddingRight: spacing.screen,
  },
  list: {
    gap: spacing.xl,
  },
  loader: {
    marginTop: spacing['5xl'],
  },
  empty: {
    textAlign: 'center',
    marginTop: spacing['5xl'],
  },
  fab: {
    position: 'absolute',
    right: spacing.screen,
    bottom: spacing.screen,
  },
  menuItem: {
    paddingVertical: spacing.xl,
  },
});
