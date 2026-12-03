import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Google from 'expo-auth-session/providers/google';
import Svg, { Path } from 'react-native-svg';
import { Button, Text } from '@/components/ui';
import { colors, fontSizes, spacing } from '@/theme';

/**
 * Client IDs de OAuth (Google Cloud Console). Como `EXPO_PUBLIC_API_URL`, Metro
 * los reemplaza por su valor al compilar: van en `.env` / `eas.json`, no se
 * leen en runtime. No son secretos (viajan en cada pedido a Google).
 */
const CLIENT_IDS = {
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || undefined,
  iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || undefined,
  androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || undefined,
};

const clientIdDeEstaPlataforma = Platform.select({
  ios: CLIENT_IDS.iosClientId,
  android: CLIENT_IDS.androidClientId,
  default: CLIENT_IDS.webClientId,
});

/**
 * Si el botón se puede mostrar en este dispositivo.
 *
 * - Sin client ID para la plataforma, el hook de Google revienta al montar.
 * - En Expo Go no funciona: Google redirige al package de la app
 *   (`com.luchoolopez.vesta:/oauthredirect`) y Expo Go tiene otro. Hace falta
 *   un development build (`eas build --profile development`) o la versión web.
 */
export const googleDisponible =
  !!clientIdDeEstaPlataforma &&
  (Platform.OS === 'web' || Constants.executionEnvironment !== ExecutionEnvironment.StoreClient);

export interface GoogleSignInButtonProps {
  title?: string;
  /** Recibe el ID token de Google; quien lo usa decide qué hacer (login, confirmar…). */
  onIdToken: (idToken: string) => Promise<void>;
  /** Errores del flujo de Google (cancelar no cuenta como error). */
  onError?: (mensaje: string) => void;
  disabled?: boolean;
}

/**
 * Botón "Continuar con Google". Renderizarlo solo si `googleDisponible`.
 *
 * Usa `expo-auth-session`: abre la pantalla de Google en el navegador del
 * sistema (o un popup en la web) y devuelve un ID token firmado por Google.
 * El backend lo verifica y emite los JWT de Vesta; la app nunca ve la
 * contraseña de Google.
 */
export function GoogleSignInButton({
  title = 'Continuar con Google',
  onIdToken,
  onError,
  disabled,
}: GoogleSignInButtonProps) {
  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    ...CLIENT_IDS,
    selectAccount: true,
  });
  const [procesando, setProcesando] = useState(false);

  // Los callbacks cambian en cada render del padre; el efecto que consume la
  // respuesta tiene que correr una sola vez por respuesta, no por render.
  const handlers = useRef({ onIdToken, onError });
  handlers.current = { onIdToken, onError };

  useEffect(() => {
    if (!response) return;

    if (response.type === 'success') {
      const idToken = response.params.id_token;
      if (!idToken) {
        handlers.current.onError?.('Google no devolvió la sesión. Probá de nuevo.');
        return;
      }
      setProcesando(true);
      handlers.current
        .onIdToken(idToken)
        .finally(() => setProcesando(false));
    } else if (response.type === 'error') {
      handlers.current.onError?.(
        response.error?.message ?? 'No pudimos conectar con Google. Probá de nuevo.',
      );
    }
    // 'cancel' / 'dismiss': la persona cerró la ventana; no hay nada que avisar.
  }, [response]);

  return (
    <Button
      title={title}
      variant="secondary"
      icon={<LogoGoogle />}
      loading={procesando}
      disabled={disabled || !request}
      onPress={() => void promptAsync()}
    />
  );
}

/** Separador "o" entre el formulario y el botón de Google. */
export function SeparadorO() {
  return (
    <View style={styles.separador} accessibilityElementsHidden importantForAccessibility="no">
      <View style={styles.linea} />
      <Text style={styles.o}>o</Text>
      <View style={styles.linea} />
    </View>
  );
}

/** La "G" de Google, como piden sus pautas de marca para el botón de acceso. */
function LogoGoogle() {
  return (
    <Svg width={20} height={20} viewBox="0 0 48 48">
      <Path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <Path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <Path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <Path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  separador: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
  },
  linea: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.brandBorder,
  },
  o: {
    fontSize: fontSizes.sm,
    color: colors.textSoft,
  },
});
