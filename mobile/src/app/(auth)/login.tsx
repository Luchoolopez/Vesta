import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AuthHeader } from '@/components/AuthHeader';
import { FormScreen } from '@/components/FormScreen';
import { GoogleSignInButton, SeparadorO, googleDisponible } from '@/components/GoogleSignInButton';
import { Button, Input, Text } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { ApiError } from '@/api/client';
import { colors, fonts, fontSizes, spacing } from '@/theme';
import { PRIVACIDAD_URL } from '@/utils/privacidad';

export default function Login() {
  const { signIn, signInWithGoogle } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    setError(null);
    setLoading(true);
    try {
      // Al quedar la sesión iniciada, el navegador raíz cambia solo al grupo (tabs).
      await signIn(email.trim(), password);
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

  const disabled = !email.trim() || !password;

  return (
    <FormScreen>
      <AuthHeader subtitle="Tu plan de comidas y tu despensa" />

      <View style={styles.form}>
        <Input
          label="Correo electrónico"
          placeholder="hola@vesta.app"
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
          textContentType="password"
        />

        <Pressable
          accessibilityRole="link"
          onPress={() => router.push('/(auth)/recuperar')}
          style={styles.olvide}
        >
          <Text style={styles.link}>¿Olvidaste tu contraseña?</Text>
        </Pressable>

        {error ? (
          <Text variant="caption" color={colors.accent}>
            {error}
          </Text>
        ) : null}

        <View style={styles.cta}>
          <Button title="Iniciar sesión" onPress={onSubmit} loading={loading} disabled={disabled} />

          {googleDisponible ? (
            <>
              <SeparadorO />
              <View style={styles.google}>
                <GoogleSignInButton onIdToken={onGoogle} onError={setError} disabled={loading} />
                {/* Si no tenía cuenta, Google la crea en el momento: tiene que
                    quedar claro que eso implica aceptar la política. */}
                <Text style={styles.legal}>
                  Si es tu primera vez, al continuar con Google aceptás la{' '}
                  <Text
                    style={styles.legalLink}
                    accessibilityRole="link"
                    onPress={() => void Linking.openURL(PRIVACIDAD_URL)}
                  >
                    política de privacidad
                  </Text>
                  .
                </Text>
              </View>
            </>
          ) : null}

          <Pressable
            accessibilityRole="link"
            onPress={() => router.replace('/(auth)/register')}
            style={styles.linkRow}
          >
            <Text variant="caption">¿No tienes cuenta? </Text>
            <Text style={styles.link}>Regístrate</Text>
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
  cta: {
    gap: spacing['3xl'],
    paddingTop: spacing.xl,
  },
  olvide: {
    alignSelf: 'flex-end',
    paddingVertical: 4,
  },
  google: {
    gap: spacing.xl,
  },
  legal: {
    fontFamily: fonts.headingRegular,
    fontSize: fontSizes.badge,
    color: colors.textMuted,
    textAlign: 'center',
  },
  legalLink: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.badge,
    color: colors.brand,
    textDecorationLine: 'underline',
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
