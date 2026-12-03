import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AuthHeader } from '@/components/AuthHeader';
import { FormScreen } from '@/components/FormScreen';
import { GoogleSignInButton, SeparadorO, googleDisponible } from '@/components/GoogleSignInButton';
import { Button, Checkbox, Input, Text } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { ApiError } from '@/api/client';
import { colors, fonts, fontSizes, spacing } from '@/theme';
import { PRIVACIDAD_URL } from '@/utils/privacidad';


/** El backend exige mínimo 8 caracteres (auth.validation.ts). */
const MIN_PASSWORD = 8;

export default function Register() {
  const { signUp, signInWithGoogle } = useAuth();
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [terms, setTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const passwordTooShort = password.length > 0 && password.length < MIN_PASSWORD;

  const onSubmit = async () => {
    setError(null);
    setLoading(true);
    try {
      // Al quedar la sesión iniciada, el navegador raíz cambia solo al grupo (tabs).
      await signUp(nombre.trim(), email.trim(), password);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos conectar con el servidor');
    } finally {
      setLoading(false);
    }
  };

  const onGoogle = async (idToken: string) => {
    setError(null);
    try {
      await signInWithGoogle(idToken);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos conectar con el servidor');
    }
  };

  const disabled =
    !nombre.trim() || !email.trim() || password.length < MIN_PASSWORD || !terms;

  return (
    <FormScreen>
      <AuthHeader subtitle="Creá tu cuenta en segundos" />

      <View style={styles.form}>
        <View style={styles.inputs}>
          <Input
            label="Nombre completo"
            placeholder="Juan Pérez"
            value={nombre}
            onChangeText={setNombre}
            autoComplete="name"
            textContentType="name"
          />
          <Input
            label="Correo electrónico"
            placeholder="ejemplo@correo.com"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
          />
          <Input
            label="Contraseña"
            placeholder="••••••••"
            value={password}
            onChangeText={setPassword}
            secureToggle
            autoCapitalize="none"
            textContentType="newPassword"
            error={passwordTooShort ? `Mínimo ${MIN_PASSWORD} caracteres` : undefined}
          />
        </View>

        <Checkbox
          checked={terms}
          onChange={setTerms}
          accessibilityLabel="Acepto la política de privacidad"
        >
          <Text style={styles.terms}>
            Acepto la{' '}
            <Text
              style={styles.termsLink}
              accessibilityRole="link"
              onPress={() => void Linking.openURL(PRIVACIDAD_URL)}
            >
              política de privacidad
            </Text>
            .
          </Text>
        </Checkbox>

        {error ? (
          <Text variant="caption" color={colors.accent}>
            {error}
          </Text>
        ) : null}

        <View style={styles.cta}>
          <Button title="Crear cuenta" onPress={onSubmit} loading={loading} disabled={disabled} />

          {googleDisponible ? (
            <>
              <SeparadorO />
              {/* Igual que el registro por email: sin aceptar la política no se
                  crea la cuenta. */}
              <GoogleSignInButton
                title="Registrarme con Google"
                onIdToken={onGoogle}
                onError={setError}
                disabled={!terms || loading}
              />
            </>
          ) : null}

          <Pressable
            accessibilityRole="link"
            onPress={() => router.replace('/(auth)/login')}
            style={styles.linkRow}
          >
            <Text variant="caption">¿Ya tienes cuenta? </Text>
            <Text style={styles.link}>Inicia sesión</Text>
          </Pressable>
        </View>
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: spacing['3xl'],
  },
  inputs: {
    gap: spacing['2xl'],
  },
  terms: {
    flex: 1,
    fontFamily: fonts.headingRegular,
    fontSize: fontSizes.badge,
    color: colors.textMuted,
  },
  termsLink: {
    fontFamily: fonts.bodySemibold,
    color: colors.brand,
    textDecorationLine: 'underline',
  },
  cta: {
    gap: spacing['3xl'],
    paddingTop: spacing.xl,
  },
  linkRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  link: {
    fontFamily: fonts.headingSemibold,
    fontSize: fontSizes.sm,
    color: colors.brand,
    textDecorationLine: 'underline',
  },
});
