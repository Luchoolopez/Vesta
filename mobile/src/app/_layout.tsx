import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import * as WebBrowser from 'expo-web-browser';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import { Outfit_400Regular, Outfit_600SemiBold, Outfit_700Bold } from '@expo-google-fonts/outfit';
import { AbrilFatface_400Regular } from '@expo-google-fonts/abril-fatface';
import 'react-native-reanimated';
// Se importa acá, lo antes posible: Chrome avisa que la app se puede instalar
// una sola vez, apenas carga la página (ver utils/pwa).
import '@/utils/pwa';

import { ErrorScreen } from '@/components/ErrorScreen';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { colors } from '@/theme';

/**
 * Expo Router usa este export como error boundary de todo el árbol: si algo
 * revienta al renderizar, muestra esta pantalla en vez de dejar la app en blanco.
 */
export { ErrorScreen as ErrorBoundary };

/**
 * El splash nativo se mantiene hasta que estén las fuentes. Sin esto se ocultaba
 * solo apenas montaba la app y quedaba un parpadeo en blanco mientras cargaban.
 */
void SplashScreen.preventAutoHideAsync();

/**
 * Login con Google en la web: Google vuelve a la app dentro del popup que abrió
 * `expo-auth-session`. Esto le pasa el resultado a la ventana original y cierra
 * el popup. Tiene que correr al cargar cualquier ruta (Google vuelve al origen
 * del sitio). En nativo no hace nada.
 */
WebBrowser.maybeCompleteAuthSession();

/**
 * Manda al usuario al grupo de rutas que corresponde según la sesión.
 *
 * Ojo con el ruteo: los grupos entre paréntesis NO agregan segmento, así que
 * una pantalla "gate" en `app/index.tsx` chocaría con `(tabs)/index.tsx` (las
 * dos quedan en "/"). Por eso el gate vive acá y el onboarding tiene su propia
 * ruta (`/onboarding`) en vez de ser el index de `(auth)`.
 */
function RootNavigator() {
  const { user, loading, recienRegistrado } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!user && !inAuthGroup) {
      router.replace('/onboarding');
    } else if (user && inAuthGroup) {
      if (recienRegistrado) {
        // Primera vez: se ofrece armar el plan de dieta (se puede saltear).
        // El flag lo apaga el cuestionario al montarse, no este efecto: si se
        // apagaba acá, el render siguiente todavía estaba en (auth) y mandaba a
        // "/" pisando esta navegación.
        router.replace({ pathname: '/configurar-dieta', params: { origen: 'registro' } });
      } else {
        router.replace('/');
      }
    }
  }, [user, loading, segments, router, recienRegistrado]);

  if (loading) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator color={colors.brand} />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(tabs)" />
      {/* Cuestionario de dieta: pantalla completa, sin la barra de pestañas. */}
      <Stack.Screen name="configurar-dieta" />
    </Stack>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: 1, staleTime: 30_000 },
        },
      }),
  );

  // Fuentes del diseño: Abril Fatface (logo), Outfit (títulos/formularios),
  // Inter (texto de interfaz). Ver src/theme/tokens.ts.
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Outfit_400Regular,
    Outfit_600SemiBold,
    Outfit_700Bold,
    AbrilFatface_400Regular,
  });

  useEffect(() => {
    // Recién acá se saca el splash: ya hay fuentes, así que no se ve el salto
    // de tipografía.
    if (fontsLoaded) void SplashScreen.hideAsync();
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <RootNavigator />
          <StatusBar style="auto" />
        </ThemeProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
  },
});
