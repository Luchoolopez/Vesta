import { useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { LocationCard } from '@/components/pantry/LocationCard';
import { PantryHeader } from '@/components/pantry/PantryHeader';
import { PantryItemRow } from '@/components/pantry/PantryItemRow';
import { Chip, Fab, LocationIcon, Screen, SearchBar, Text } from '@/components/ui';
import { useHousehold } from '@/hooks/useHousehold';
import { useLocations } from '@/hooks/useLocations';
import { useAdjustPantry, usePantry } from '@/hooks/usePantry';
import { colors, spacing } from '@/theme';

/**
 * Despensa (pantry-home).
 *
 * Dos estados:
 * - Sin filtros → grid de ubicaciones con su contador (lo que muestra el diseño).
 * - Con búsqueda o ubicación elegida → lista de productos de ese recorte, con
 *   el control −/+ para descontar o reponer stock.
 */
export default function PantryHome() {
  const [search, setSearch] = useState('');
  const [locationId, setLocationId] = useState<number | null>(null);

  const household = useHousehold();
  const locations = useLocations();

  const filtering = search.trim().length > 0 || locationId !== null;
  const pantry = usePantry(
    { search: search.trim() || undefined, locationId: locationId ?? undefined, limit: 50 },
    filtering,
  );
  const adjust = useAdjustPantry();

  const refreshing =
    (locations.isRefetching && !locations.isLoading) || (pantry.isRefetching && !pantry.isLoading);

  const onRefresh = () => {
    void locations.refetch();
    if (filtering) void pantry.refetch();
  };

  return (
    <Screen edges={['top']}>
      <PantryHeader householdName={household.data?.nombre} />

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} />
        }
      >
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
                    size={16}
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
            onAdjust={(id, delta) => adjust.mutate({ id, delta })}
            adjustingId={adjust.isPending ? adjust.variables?.id : undefined}
          />
        ) : (
          <LocationGrid
            locations={locations.data ?? []}
            onSelect={(id) => setLocationId(id)}
          />
        )}
      </ScrollView>

      <View style={styles.fab}>
        <Fab
          accessibilityLabel="Agregar producto"
          onPress={() =>
            router.push({
              pathname: '/nuevo-producto',
              // Si hay una ubicación filtrada, viene preseleccionada en el alta.
              params: locationId ? { locationId: String(locationId) } : undefined,
            })
          }
        />
      </View>
    </Screen>
  );
}

function LocationGrid({
  locations,
  onSelect,
}: {
  locations: import('@/api/location.api').Location[];
  onSelect: (id: number) => void;
}) {
  if (locations.length === 0) {
    return (
      <Text variant="caption" style={styles.empty}>
        Todavía no tenés ubicaciones. Creá una para empezar a cargar productos.
      </Text>
    );
  }

  return (
    <View style={styles.grid}>
      {locations.map((loc) => (
        <View key={loc.id} style={styles.gridItem}>
          <LocationCard location={loc} onPress={() => onSelect(loc.id)} />
        </View>
      ))}
    </View>
  );
}

function PantryList({
  items,
  loading,
  onAdjust,
  adjustingId,
}: {
  items: import('@/api/pantry.api').PantryItem[];
  loading: boolean;
  onAdjust: (id: number, delta: number) => void;
  adjustingId?: number;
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
        <PantryItemRow
          key={item.id}
          item={item}
          adjusting={adjustingId === item.id}
          onAdjust={(delta) => onAdjust(item.id, delta)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.xl,
    // Aire para que el FAB no tape la última tarjeta.
    paddingBottom: 96,
    gap: spacing.xl,
  },
  chips: {
    gap: spacing.md,
    paddingRight: spacing.screen,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xl,
  },
  gridItem: {
    // Dos columnas con 12 de gap.
    width: '48%',
    flexGrow: 1,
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
});
