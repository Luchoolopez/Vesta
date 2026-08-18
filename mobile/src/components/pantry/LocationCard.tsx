import { StyleSheet, View } from 'react-native';
import { Badge, Card, IconBox, LocationIcon, Text } from '@/components/ui';
import type { Location } from '@/api/location.api';

export type LocationCardProps = {
  location: Location;
  onPress?: () => void;
};

/** Tarjeta del grid: ícono, contador de productos y nombre de la ubicación. */
export function LocationCard({ location, onPress }: LocationCardProps) {
  const count = Number(location.productCount) || 0;

  return (
    <Card style={styles.card} onPress={onPress}>
      <View style={styles.top}>
        <IconBox>
          <LocationIcon name={location.icono} />
        </IconBox>
        <Badge label={`${count} ${count === 1 ? 'producto' : 'productos'}`} />
      </View>
      <Text variant="chip" numberOfLines={1}>
        {location.nombre}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
