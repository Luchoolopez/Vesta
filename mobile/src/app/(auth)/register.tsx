import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AuthHeader } from '@/components/AuthHeader';
import { Button, Checkbox, Input, Screen, Text } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { ApiError } from '@/api/client';
import { colors, fonts, fontSizes, spacing } from '@/theme';

/** El backend exige mínimo 8 caracteres (auth.validation.ts). */
const MIN_PASSWORD = 8;

export default function Register() {
  const { signUp } = useAuth();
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
      await signUp(nombre.trim(), email.trim(), password);
      router.replace('/(tabs)');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos conectar con el servidor');
    } finally {
      setLoading(false);
    }
  };

  const disabled =
    !nombre.trim() || !email.trim() || password.length < MIN_PASSWORD || !terms;

  return (
    <Screen>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <AuthHeader subtitle="Crea tu cuenta en segundos" />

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
              accessibilityLabel="Acepto los Términos de Servicio y Privacidad"
            >
              <Text style={styles.terms}>Acepto los Términos de Servicio y Privacidad.</Text>
            </Checkbox>

            {error ? (
              <Text variant="caption" color={colors.accent}>
                {error}
              </Text>
            ) : null}

            <View style={styles.cta}>
              <Button
                title="Crear cuenta"
                onPress={onSubmit}
                loading={loading}
                disabled={disabled}
              />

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
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: spacing['5xl'],
    paddingBottom: spacing['5xl'],
  },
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
