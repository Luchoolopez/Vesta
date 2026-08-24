import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { FormScreen } from '@/components/FormScreen';
import { Button, Input, Logo, Text } from '@/components/ui';
import * as authApi from '@/api/auth.api';
import { ApiError } from '@/api/client';
import { colors, fonts, fontSizes, radii, sizes, spacing } from '@/theme';

/** El backend exige mínimo 8 caracteres (auth.validation.ts). */
const MIN_PASSWORD = 8;

/**
 * Paso 2 de la recuperación: código + contraseña nueva.
 *
 * No está en Figma (el diseño cubre solo el pedido), así que sigue el mismo
 * lenguaje visual que `recuperar` y las pantallas de auth.
 *
 * Se pide un código y no un link porque el mail tendría que abrir la app: los
 * links con esquema propio (`vesta://`) los bloquean varios clientes de correo,
 * y para un link web haría falta un dominio propio que todavía no hay.
 */
export default function NuevaContrasena() {
  const params = useLocalSearchParams<{ email?: string }>();

  const [codigo, setCodigo] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [listo, setListo] = useState(false);

  const passwordCorta = password.length > 0 && password.length < MIN_PASSWORD;

  const onSubmit = async () => {
    setError(null);
    setLoading(true);
    try {
      await authApi.resetPassword(codigo.trim(), password);
      setListo(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos conectar con el servidor');
    } finally {
      setLoading(false);
    }
  };

  if (listo) {
    return (
      <FormScreen contentStyle={styles.content}>
        <View style={styles.brand}>
          <Logo variant="wordmark" size={52} />
          <Text style={styles.titulo}>Contraseña actualizada</Text>
          <Text style={styles.bajada}>
            Ya podés entrar con tu contraseña nueva. Si habías dejado la sesión abierta en otro
            teléfono, se cerró por seguridad.
          </Text>
        </View>

        <Button title="Iniciar sesión" onPress={() => router.replace('/(auth)/login')} />
      </FormScreen>
    );
  }

  return (
    <FormScreen contentStyle={styles.content}>
      <View style={styles.nav}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Volver"
          hitSlop={8}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(auth)/login'))}
          style={({ pressed }) => [styles.backBox, pressed && styles.pressed]}
        >
          <ChevronLeft size={sizes.iconSm} color={colors.text} />
        </Pressable>
      </View>

      <View style={styles.brand}>
        <Logo variant="wordmark" size={52} />
        <Text style={styles.titulo}>Revisá tu correo</Text>
        <Text style={styles.bajada}>
          {params.email
            ? `Si ${params.email} tiene cuenta, te llega un código de 6 caracteres. Vence en 30 minutos.`
            : 'Ingresá el código de 6 caracteres que te llegó por mail y elegí tu contraseña nueva.'}
        </Text>
      </View>

      <View style={styles.form}>
        <Input
          label="Código"
          placeholder="ABC123"
          value={codigo}
          onChangeText={(t) => setCodigo(t.toUpperCase())}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={12}
        />

        <Input
          label="Contraseña nueva"
          placeholder="Mínimo 8 caracteres"
          value={password}
          onChangeText={setPassword}
          secureToggle
          error={passwordCorta ? `Al menos ${MIN_PASSWORD} caracteres` : undefined}
        />

        {error ? (
          <Text variant="caption" color={colors.danger}>
            {error}
          </Text>
        ) : null}

        <Button
          title="Cambiar contraseña"
          loading={loading}
          disabled={!codigo.trim() || password.length < MIN_PASSWORD}
          onPress={() => void onSubmit()}
        />
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  content: {
    justifyContent: 'flex-start',
    gap: spacing['5xl'],
  },
  nav: {
    paddingTop: spacing['3xl'],
  },
  backBox: {
    width: sizes.headerButton,
    height: sizes.headerButton,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: {
    alignItems: 'center',
    gap: spacing.md,
  },
  titulo: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.title,
    color: colors.text,
    textAlign: 'center',
  },
  bajada: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.sm,
    lineHeight: fontSizes.sm * 1.5,
    color: colors.textMuted,
    textAlign: 'center',
  },
  form: {
    gap: spacing['4xl'],
  },
  pressed: {
    opacity: 0.6,
  },
});
