import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Camera } from 'lucide-react-native';
import { Button, Screen, Text, ScreenHeader } from '@/components/ui';
import { colors, spacing } from '@/theme';

/**
 * Escaneo de código de barras.
 *
 * Todavía no está implementado: falta sumar `expo-camera` y el lookup contra
 * Open Food Facts (es el ítem ⭐ del backlog). Mientras tanto la pantalla existe
 * para que el botón de la barra no sea un botón muerto, y ofrece la carga manual.
 */
export default function Escanear() {
  return (
    <Screen edges={['top']}>
      <ScreenHeader title="Escanear producto" onBack={() => router.back()} />

      <View style={styles.container}>
        <View style={styles.icon}>
          <Camera size={40} color={colors.brand} />
        </View>

        <Text variant="title" style={styles.center}>
          Todavía no disponible
        </Text>
        <Text variant="caption" style={styles.center}>
          Vamos a poder escanear el código de barras y completar solos el nombre, la categoría y la
          información del producto. Por ahora, cargalo a mano.
        </Text>

        <Button
          title="Cargar producto a mano"
          onPress={() => router.replace('/nuevo-producto')}
          style={styles.cta}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing['5xl'],
    gap: spacing.xl,
  },
  icon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  center: {
    textAlign: 'center',
  },
  cta: {
    marginTop: spacing['4xl'],
  },
});
