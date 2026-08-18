import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Camera, UserPlus } from 'lucide-react-native';
import { FormScreen } from '@/components/FormScreen';
import { Button, Input, Screen, ScreenHeader, Text } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { ApiError } from '@/api/client';
import type { UpdateMeInput } from '@/api/auth.api';
import { colors, fonts, fontSizes, radii, shadows, sizes, spacing } from '@/theme';

/** Iniciales para el avatar mientras no haya foto. */
function iniciales(nombre?: string | null, apellido?: string | null) {
  const letras = `${nombre?.trim()[0] ?? ''}${apellido?.trim()[0] ?? ''}`;
  return letras.toUpperCase() || '?';
}

export default function Perfil() {
  const { user, signOut, updateProfile } = useAuth();

  const [nombre, setNombre] = useState(user?.nombre ?? '');
  const [apellido, setApellido] = useState(user?.apellido ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [telefono, setTelefono] = useState(user?.telefono ?? '');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const onBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const onGuardar = async () => {
    setError(null);
    setAviso(null);

    // Solo se manda lo que cambió; los opcionales vacíos viajan como null.
    const cambios: UpdateMeInput = {};
    if (nombre.trim() !== user?.nombre) cambios.nombre = nombre.trim();
    if ((apellido.trim() || null) !== user?.apellido) cambios.apellido = apellido.trim() || null;
    if ((telefono.trim() || null) !== user?.telefono) cambios.telefono = telefono.trim() || null;
    if (email.trim().toLowerCase() !== user?.email) cambios.email = email.trim();

    if (Object.keys(cambios).length === 0) {
      setAviso('No hay cambios para guardar');
      return;
    }
    if (!cambios.nombre && cambios.nombre !== undefined) {
      setError('El nombre no puede quedar vacío');
      return;
    }

    setGuardando(true);
    try {
      await updateProfile(cambios);
      setAviso('Cambios guardados');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos guardar los cambios');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Screen edges={['top']}>
      <ScreenHeader
        title="Mi Perfil"
        onBack={onBack}
        right={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Agregar miembro al hogar"
            hitSlop={8}
            onPress={() => router.push('/invitar-miembro')}
            style={({ pressed }) => (pressed ? styles.pressed : null)}
          >
            <UserPlus size={sizes.iconLg} color={colors.brand} />
          </Pressable>
        }
      />

      <FormScreen contentStyle={styles.content}>
        <View style={styles.avatarContainer}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{iniciales(user?.nombre, user?.apellido)}</Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cambiar foto de perfil"
            onPress={() => setAviso('Cambiar la foto va a estar disponible pronto')}
            style={({ pressed }) => [styles.cameraBadge, pressed && styles.pressed]}
          >
            <Camera size={sizes.iconSm} color={colors.surface} />
          </Pressable>
        </View>

        <View style={styles.card}>
          <Input label="Nombre" value={nombre} onChangeText={setNombre} autoCapitalize="words" />
          <Input
            label="Apellido"
            value={apellido}
            onChangeText={setApellido}
            autoCapitalize="words"
          />
          <Input
            label="Correo Electrónico"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <Input
            label="Teléfono"
            value={telefono}
            onChangeText={setTelefono}
            keyboardType="phone-pad"
            placeholder="+54 9 11 1234 5678"
          />
        </View>

        {error ? (
          <Text variant="caption" color={colors.danger} style={styles.mensaje}>
            {error}
          </Text>
        ) : null}
        {aviso ? (
          <Text variant="caption" color={colors.textSoft} style={styles.mensaje}>
            {aviso}
          </Text>
        ) : null}

        <View style={styles.actions}>
          <Button title="Guardar Cambios" loading={guardando} onPress={onGuardar} />

          <Pressable
            accessibilityRole="button"
            onPress={() => void signOut()}
            style={({ pressed }) => [styles.logout, pressed && styles.pressed]}
          >
            <Text style={styles.logoutText}>Cerrar Sesión</Text>
          </Pressable>
        </View>
      </FormScreen>
    </Screen>
  );
}

const AVATAR = 80;

const styles = StyleSheet.create({
  content: {
    paddingTop: spacing.xl,
    gap: spacing.screen,
  },
  avatarContainer: {
    alignSelf: 'center',
    width: AVATAR,
    height: AVATAR,
  },
  avatar: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.title,
    color: colors.textSoft,
  },
  cameraBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 28,
    height: 28,
    borderRadius: radii.pill,
    backgroundColor: colors.brand,
    borderWidth: 2,
    borderColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.button,
    padding: spacing['4xl'],
    gap: spacing['3xl'],
    ...shadows.card,
  },
  mensaje: {
    textAlign: 'center',
  },
  actions: {
    gap: spacing['3xl'],
    alignItems: 'stretch',
  },
  logout: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  logoutText: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.md,
    color: colors.danger,
  },
  pressed: {
    opacity: 0.6,
  },
});
