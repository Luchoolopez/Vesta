import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Camera } from 'lucide-react-native';
import { colors, radii, shadows, sizes } from '@/theme';

/**
 * Botón de cámara del centro de la bottom nav.
 *
 * Sobresale por encima de la barra (como en el diseño), así que va envuelto en
 * un contenedor sin ancho propio para no desacomodar las pestañas.
 */
export function CameraTabButton() {
  return (
    <View style={styles.wrapper} pointerEvents="box-none">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Escanear producto"
        onPress={() => router.push('/escanear')}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        <Camera size={sizes.iconXl} color={colors.textOnBrand} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  button: {
    width: 56,
    height: 56,
    borderRadius: radii.fab,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
    // Sobresale hacia arriba de la barra.
    marginTop: -18,
    borderWidth: 4,
    borderColor: colors.surface,
    ...shadows.fab,
  },
  pressed: {
    opacity: 0.85,
  },
});
