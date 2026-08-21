import { ScrollView, StyleSheet, View } from 'react-native';
import type { ErrorBoundaryProps } from 'expo-router';
import { TriangleAlert } from 'lucide-react-native';
import { Button, Screen, Text } from '@/components/ui';
import { colors, radii, sizes, spacing } from '@/theme';

/**
 * Pantalla que muestra Expo Router cuando algo revienta al renderizar.
 *
 * Sin esto la app queda en blanco (la "pantalla blanca de la muerte") y el
 * usuario no tiene forma de salir. El detalle técnico solo se muestra en dev:
 * en producción no sirve de nada y puede filtrar datos internos.
 */
export function ErrorScreen({ error, retry }: ErrorBoundaryProps) {
  return (
    <Screen edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.icono}>
          <TriangleAlert size={sizes.iconXl} color={colors.accent} />
        </View>

        <Text variant="title" style={styles.centrado}>
          Algo salió mal
        </Text>

        <Text variant="caption" style={styles.centrado}>
          Se rompió algo de nuestro lado. Probá de nuevo; si sigue pasando, cerrá y volvé a abrir
          la app.
        </Text>

        {/* `__DEV__` es global de React Native: false en las builds de release. */}
        {__DEV__ ? (
          <View style={styles.detalle}>
            <Text variant="badge" color={colors.textSubtle}>
              DETALLE (SOLO EN DESARROLLO)
            </Text>
            <Text variant="caption" style={styles.mensaje}>
              {error.message}
            </Text>
          </View>
        ) : null}

        <Button title="Reintentar" onPress={retry} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.screen,
    gap: spacing['4xl'],
  },
  icono: {
    alignSelf: 'center',
    width: sizes.button,
    height: sizes.button,
    borderRadius: radii.pill,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centrado: {
    textAlign: 'center',
  },
  detalle: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.card,
    padding: spacing['3xl'],
    gap: spacing.md,
  },
  mensaje: {
    color: colors.text,
  },
});
