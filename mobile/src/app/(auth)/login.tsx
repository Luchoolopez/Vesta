import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AuthHeader } from '@/components/AuthHeader';
import { Button, Input, Screen, Text } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { ApiError } from '@/api/client';
import { colors, fonts, fontSizes, spacing } from '@/theme';

export default function Login() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    setError(null);
    setLoading(true);
    try {
      await signIn(email.trim(), password);
      router.replace('/(tabs)');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos conectar con el servidor');
    } finally {
      setLoading(false);
    }
  };

  const disabled = !email.trim() || !password;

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
          <AuthHeader subtitle="Tu despensa, inteligente" />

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

            {error ? (
              <Text variant="caption" color={colors.accent}>
                {error}
              </Text>
            ) : null}

            <View style={styles.cta}>
              <Button
                title="Iniciar sesión"
                onPress={onSubmit}
                loading={loading}
                disabled={disabled}
              />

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
