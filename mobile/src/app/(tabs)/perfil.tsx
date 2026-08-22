import { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Camera, Coffee, Pencil, UserPlus } from 'lucide-react-native';
import { FormScreen } from '@/components/FormScreen';
import { Button, Input, Screen, ScreenHeader, Text } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { ApiError } from '@/api/client';
import type { UpdateMeInput } from '@/api/auth.api';
import { colors, fonts, fontSizes, radii, shadows, sizes, spacing } from '@/theme';

/** Portfolio del autor, linkeado desde la tarjeta del proyecto. */
const PORTFOLIO_URL = 'https://luciano-portafolio.vercel.app/';

/** Link de Cafecito. Sale de env para no dejar la cuenta hardcodeada. */
const CAFECITO_URL = process.env.EXPO_PUBLIC_CAFECITO_URL ?? 'https://cafecito.app/';

/** Iniciales para el avatar mientras no haya foto. */
function iniciales(nombre?: string | null, apellido?: string | null) {
  const letras = `${nombre?.trim()[0] ?? ''}${apellido?.trim()[0] ?? ''}`;
  return letras.toUpperCase() || '?';
}

export default function Perfil() {
  const { user, signOut, updateProfile } = useAuth();

  /**
   * Arranca en modo lectura, como el diseño. "Editar perfil" convierte los
   * mismos campos en inputs: así no hace falta una pantalla aparte y no se
   * puede cambiar nada sin querer.
   */
  const [editando, setEditando] = useState(false);

  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [email, setEmail] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  // Los campos siguen al usuario: al entrar y cada vez que se guarda.
  useEffect(() => {
    setNombre(user?.nombre ?? '');
    setApellido(user?.apellido ?? '');
    setEmail(user?.email ?? '');
  }, [user]);

  const onBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const cancelar = () => {
    setNombre(user?.nombre ?? '');
    setApellido(user?.apellido ?? '');
    setEmail(user?.email ?? '');
    setError(null);
    setEditando(false);
  };

  const onGuardar = async () => {
    setError(null);
    setAviso(null);

    // Solo se manda lo que cambió; los opcionales vacíos viajan como null.
    const cambios: UpdateMeInput = {};
    if (nombre.trim() !== user?.nombre) cambios.nombre = nombre.trim();
    if ((apellido.trim() || null) !== user?.apellido) cambios.apellido = apellido.trim() || null;
    if (email.trim().toLowerCase() !== user?.email) cambios.email = email.trim();

    if (Object.keys(cambios).length === 0) {
      setEditando(false);
      return;
    }
    if (cambios.nombre !== undefined && !cambios.nombre) {
      setError('El nombre no puede quedar vacío');
      return;
    }

    setGuardando(true);
    try {
      await updateProfile(cambios);
      setAviso('Cambios guardados');
      setEditando(false);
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
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitulo}>Información de perfil</Text>

            <Pressable
              accessibilityRole="button"
              onPress={() => (editando ? cancelar() : setEditando(true))}
              style={({ pressed }) => [styles.pill, pressed && styles.pressed]}
            >
              {!editando ? <Pencil size={sizes.iconSm} color={colors.brand} /> : null}
              {/* "Editar" y no "Editar perfil" como el diseño: con el título al
                  lado no entra en una línea ni en pantallas de 402px. */}
              <Text style={styles.pillTexto}>{editando ? 'Cancelar' : 'Editar'}</Text>
            </Pressable>
          </View>

          {editando ? (
            <View style={styles.formulario}>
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
            </View>
          ) : (
            <View>
              <Dato label="Nombre" valor={user?.nombre} />
              <Dato label="Apellido" valor={user?.apellido} />
              <Dato label="Correo Electrónico" valor={user?.email} ultimo />
            </View>
          )}

          {error ? (
            <Text variant="caption" color={colors.danger}>
              {error}
            </Text>
          ) : null}
          {aviso && !editando ? (
            <Text variant="caption" color={colors.textSoft}>
              {aviso}
            </Text>
          ) : null}

          {editando ? (
            <Button title="Guardar Cambios" loading={guardando} onPress={() => void onGuardar()} />
          ) : null}

          <View style={styles.divisor} />

          <Pressable
            accessibilityRole="button"
            onPress={() => void signOut()}
            style={({ pressed }) => [styles.logout, pressed && styles.pressed]}
          >
            <Text style={styles.logoutText}>Cerrar Sesión</Text>
          </Pressable>
        </View>

        <View style={styles.acciones}>
          <View style={styles.about}>
            <Text style={styles.aboutTexto}>
              Este es un proyecto independiente que aún se encuentra en desarrollo. Está sujeto a
              cambios y mejoras continuas.
            </Text>
            <Text style={styles.aboutTexto}>
              Su propósito es ayudar a familias a tener un mejor orden de sus cosas en el hogar, y es
              totalmente gratuito.
            </Text>
            <Text style={styles.aboutTexto}>
              Desarrollado por{' '}
              <Text
                style={styles.autor}
                onPress={() => void Linking.openURL(PORTFOLIO_URL)}
                accessibilityRole="link"
              >
                Luciano Nicolás López González
              </Text>
            </Text>

            <Pressable
              accessibilityRole="link"
              accessibilityLabel="Apoyá el proyecto en Cafecito"
              onPress={() => void Linking.openURL(CAFECITO_URL)}
              style={({ pressed }) => [styles.cafecito, pressed && styles.pressed]}
            >
              <Coffee size={sizes.iconMd} color={colors.brand} />
              <Text style={styles.cafecitoTexto}>Apoyá el proyecto en Cafecito ☕</Text>
            </Pressable>
          </View>
        </View>
      </FormScreen>
    </Screen>
  );
}

/** Par label/valor del modo lectura, con la línea divisoria del diseño. */
function Dato({
  label,
  valor,
  ultimo = false,
}: {
  label: string;
  valor?: string | null;
  ultimo?: boolean;
}) {
  return (
    <View style={styles.dato}>
      <Text style={styles.datoLabel}>{label}</Text>
      <Text style={styles.datoValor}>{valor?.trim() || '—'}</Text>
      {!ultimo ? <View style={styles.divisorCampo} /> : null}
    </View>
  );
}

const AVATAR = 80;

const styles = StyleSheet.create({
  content: {
    // FormScreen trae 32 por defecto (las pantallas de auth); estos diseños
    // piden 24, así que se pisa acá.
    paddingHorizontal: spacing.screen,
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
    padding: spacing.screen,
    gap: spacing['4xl'],
    ...shadows.card,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    // En pantallas angostas el título y el pill no entran juntos: en vez de
    // partir el título en dos líneas, baja el pill y queda pegado a la derecha.
    flexWrap: 'wrap',
    rowGap: spacing.xl,
    columnGap: spacing.md,
  },
  cardTitulo: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.lg,
    color: colors.text,
  },
  pill: {
    flexShrink: 0,
    // Contra el borde derecho, entre o no en la misma línea que el título.
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pillTexto: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.chip,
    color: colors.brand,
  },
  formulario: {
    gap: spacing['3xl'],
  },
  dato: {
    gap: spacing.sm,
    paddingBottom: spacing.lg,
  },
  datoLabel: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.badge,
    color: colors.textSoft,
  },
  datoValor: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.md,
    color: colors.text,
  },
  divisor: {
    height: 1,
    backgroundColor: colors.border,
  },
  divisorCampo: {
    height: 1,
    backgroundColor: colors.border,
    marginTop: spacing.lg,
  },
  autor: {
    fontFamily: fonts.bodySemibold,
    color: colors.brand,
    textDecorationLine: 'underline',
  },
  acciones: {
    gap: spacing['3xl'],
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
  about: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.button,
    padding: spacing['3xl'],
    gap: spacing.xl,
  },
  aboutTexto: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.chip,
    lineHeight: fontSizes.chip * 1.5,
    color: colors.textMuted,
  },
  cafecito: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing['2xl'],
    paddingVertical: spacing.xl,
    borderRadius: radii.xl,
    backgroundColor: 'rgba(85, 110, 93, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(85, 110, 93, 0.2)',
  },
  cafecitoTexto: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.sm,
    color: colors.brand,
  },
  pressed: {
    opacity: 0.6,
  },
});
