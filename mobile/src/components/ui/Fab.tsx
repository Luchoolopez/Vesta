import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { Plus } from 'lucide-react-native';
import { colors, radii, shadows, sizes } from '@/theme';

export type FabProps = {
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

/** Botón flotante de acción (agregar producto). */
export function Fab({ onPress, accessibilityLabel = 'Agregar', style }: FabProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [styles.fab, pressed ? styles.pressed : null, style]}
    >
      <Plus size={sizes.iconXl} color={colors.textOnBrand} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    width: sizes.fab,
    height: sizes.fab,
    borderRadius: radii.fab,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.fab,
  },
  pressed: {
    opacity: 0.85,
  },
});
