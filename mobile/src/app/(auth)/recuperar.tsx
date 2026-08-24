import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { FormScreen } from '@/components/FormScreen';
import { Button, Input, Logo, Text } from '@/components/ui';
import * as authApi from '@/api/auth.api';
import { ApiError } from '@/api/client';
import { colors, fonts, fontSizes, radii, sizes, spacing } from '@/theme';

/**
 * Paso 1 de la recuperación (`forgot-password` en Figma): pedir el código.
 *
 * El backend responde lo mismo exista o no la cuenta, así que acá siempre se
 * pasa al paso 2. Decir "ese mail no está registrado" le regalaría a cualquiera
 * una forma de averiguar qué direcciones tienen cuenta.
 */
export default function Recuperar() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    setError(null);
    setLoading(true);
    try {
      await authApi.forgotPassword(email.trim());
      router.push({ pathname: '/(auth)/nueva-contrasena', params: { email: email.trim() } });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos conectar con el servidor');
    } finally {
      setLoading(false);
    }
  };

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
        <Text style={styles.titulo}>Recuperar contraseña</Text>
        <Text style={styles.bajada}>
          Ingresá tu correo electrónico y te enviaremos instrucciones para restablecer tu
          contraseña.
        </Text>
      </View>

      <View style={styles.form}>
        <Input
          label="Correo electrónico"
          placeholder="hola@vesta.app"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
        />

        {error ? (
          <Text variant="caption" color={colors.danger}>
            {error}
          </Text>
        ) : null}

        <Button
          title="Enviar instrucciones"
          loading={loading}
          disabled={!email.trim()}
          onPress={() => void onSubmit()}
        />

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/(auth)/nueva-contrasena')}
          style={({ pressed }) => [styles.yaTengo, pressed && styles.pressed]}
        >
          <Text style={styles.yaTengoTexto}>Ya tengo un código</Text>
        </Pressable>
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
  yaTengo: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  yaTengoTexto: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.sm,
    color: colors.brand,
  },
  pressed: {
    opacity: 0.6,
  },
});
