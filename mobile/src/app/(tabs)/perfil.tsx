import { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import {
  CircleQuestionMark,
  Coffee,
  History,
  KeyRound,
  Mail,
  Pencil,
  Salad,
  Smartphone,
  TriangleAlert,
  Users,
} from 'lucide-react-native';
import { FormScreen } from '@/components/FormScreen';
import { ALTO_HEADER, BottomSheet, Button, Input, Screen, ScreenHeader, Text } from '@/components/ui';
import { useHeaderScroll } from '@/hooks/useHeaderScroll';
import { useHousehold } from '@/hooks/useHousehold';
import { useMyInvitations } from '@/hooks/useInvitations';
import { useNutritionProfile } from '@/hooks/useDiet';
import { OBJETIVO_LABEL, formatearKcal, personas } from '@/utils/dieta';
import { instalar, useModoInstalacion } from '@/utils/pwa';
import { PasosIOS } from '@/components/InstallBanner';
import { useAuth } from '@/context/AuthContext';
import { ApiError } from '@/api/client';
import { calcularCambiosPerfil, iniciales } from '@/utils/perfil';
import { PRIVACIDAD_URL } from '@/utils/privacidad';
import { GoogleSignInButton, googleDisponible } from '@/components/GoogleSignInButton';
import { colors, fonts, fontSizes, radii, shadows, sizes, spacing } from '@/theme';

/** Portfolio del autor, linkeado desde la tarjeta del proyecto. */
const PORTFOLIO_URL = 'https://luciano-portafolio.vercel.app/';

/** Link de Cafecito. Sale de env para no dejar la cuenta hardcodeada. */
const CAFECITO_URL = process.env.EXPO_PUBLIC_CAFECITO_URL ?? 'https://cafecito.app/vesta_app';


export default function Perfil() {
  const { user, signOut, updateProfile, deleteAccount } = useAuth();
  const { scrolled, scrollProps } = useHeaderScroll();
  const household = useHousehold();
  const misInvitaciones = useMyInvitations();
  const dieta = useNutritionProfile();
  const modoInstalacion = useModoInstalacion();
  const [pasosIOS, setPasosIOS] = useState(false);

  /** Invitación que le llegó a esta persona y todavía no resolvió. */
  const invitacionPendiente = misInvitaciones.data?.[0] ?? null;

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

  /** Borrar la cuenta: hoja aparte con confirmación por contraseña. */
  const [borrando, setBorrando] = useState(false);
  const [passwordBorrar, setPasswordBorrar] = useState('');
  const [errorBorrar, setErrorBorrar] = useState<string | null>(null);
  const [borrandoAhora, setBorrandoAhora] = useState(false);

  /**
   * Las cuentas creadas con Google no tienen contraseña: se confirma volviendo
   * a entrar con Google. `!== false` por si el backend todavía no manda el campo.
   */
  const tienePassword = user?.tienePassword !== false;

  const onBorrarConGoogle = async (googleIdToken: string) => {
    setErrorBorrar(null);
    try {
      await deleteAccount({ googleIdToken });
    } catch (err) {
      setErrorBorrar(err instanceof ApiError ? err.message : 'No pudimos borrar la cuenta');
    }
  };

  const onBorrarCuenta = async () => {
    setErrorBorrar(null);
    setBorrandoAhora(true);
    try {
      await deleteAccount({ password: passwordBorrar });
      // Al quedar sin sesión, el navegador raíz vuelve solo al onboarding.
    } catch (err) {
      setErrorBorrar(err instanceof ApiError ? err.message : 'No pudimos borrar la cuenta');
      setBorrandoAhora(false);
    }
  };

  const EMAIL = 'Luchoolopez2810@gmail.com'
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

    const cambios = calcularCambiosPerfil(user, { nombre, apellido, email });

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
      <ScreenHeader title="Mi Perfil" onBack={onBack} floating scrolled={scrolled} />

      <FormScreen contentStyle={styles.content} onScroll={scrollProps.onScroll}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{iniciales(user?.nombre, user?.apellido)}</Text>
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

        {invitacionPendiente ? (
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              router.push({
                pathname: '/invitacion',
                params: { codigo: invitacionPendiente.codigo },
              })
            }
            style={({ pressed }) => [styles.invitacion, pressed && styles.pressed]}
          >
            <View style={styles.invitacionIcono}>
              <Mail size={sizes.iconMd} color={colors.brand} />
            </View>
            <View style={styles.invitacionTexto}>
              <Text style={styles.invitacionTitulo}>Te invitaron a un hogar</Text>
              <Text variant="caption">Tocá para ver de quién es y decidir</Text>
            </View>
          </Pressable>
        ) : null}

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/invitar-miembro')}
          style={({ pressed }) => [styles.hogar, pressed && styles.pressed]}
        >
          <View style={styles.hogarIcono}>
            <Users size={sizes.iconMd} color={colors.brand} />
          </View>
          <View style={styles.invitacionTexto}>
            <Text style={styles.invitacionTitulo}>{household.data?.nombre ?? 'Mi hogar'}</Text>
            <Text variant="caption">
              {household.data?.members.length ?? 0}{' '}
              {household.data?.members.length === 1 ? 'miembro' : 'miembros'}
            </Text>
          </View>
        </Pressable>

        {/* Salida para quien fue invitada a un correo distinto del de su cuenta:
            ahí la invitación no aparece sola y el código es la única forma. */}
        {!invitacionPendiente ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/invitacion')}
            style={({ pressed }) => [styles.politica, pressed && styles.pressed]}
          >
            <View style={styles.unirmeFila}>
              <KeyRound size={sizes.iconSm} color={colors.textSoft} />
              <Text style={styles.politicaTexto}>Unirme con un código</Text>
            </View>
          </Pressable>
        ) : null}

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/historial')}
          style={({ pressed }) => [styles.hogar, pressed && styles.pressed]}
        >
          <View style={styles.hogarIcono}>
            <History size={sizes.iconMd} color={colors.brand} />
          </View>
          <View style={styles.invitacionTexto}>
            <Text style={styles.invitacionTitulo}>Historial de movimientos</Text>
            <Text variant="caption">Quién agregó, consumió o compró cada cosa</Text>
          </View>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/configurar-dieta')}
          style={({ pressed }) => [styles.hogar, pressed && styles.pressed]}
        >
          <View style={styles.hogarIcono}>
            <Salad size={sizes.iconMd} color={colors.brand} />
          </View>
          <View style={styles.invitacionTexto}>
            <Text style={styles.invitacionTitulo}>Plan de alimentación</Text>
            <Text variant="caption">
              {dieta.data
                ? `${OBJETIVO_LABEL[dieta.data.objetivo]} · ${formatearKcal(dieta.data.caloriasObjetivo)} kcal/día${
                    dieta.data.porciones > 1 ? ` · para ${personas(dieta.data.porciones)}` : ''
                  }`
                : 'Armá tu dieta semanal en un minuto'}
            </Text>
          </View>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/ayuda')}
          style={({ pressed }) => [styles.hogar, pressed && styles.pressed]}
        >
          <View style={styles.hogarIcono}>
            <CircleQuestionMark size={sizes.iconMd} color={colors.brand} />
          </View>
          <View style={styles.invitacionTexto}>
            <Text style={styles.invitacionTitulo}>Cómo funciona</Text>
            <Text variant="caption">Guía de cada parte de la app</Text>
          </View>
        </Pressable>

        {/* Solo en el navegador del celular, si todavía no está instalada. */}
        {modoInstalacion === 'prompt' || modoInstalacion === 'ios' ? (
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              modoInstalacion === 'ios' ? setPasosIOS(true) : void instalar()
            }
            style={({ pressed }) => [styles.hogar, pressed && styles.pressed]}
          >
            <View style={styles.hogarIcono}>
              <Smartphone size={sizes.iconMd} color={colors.brand} />
            </View>
            <View style={styles.invitacionTexto}>
              <Text style={styles.invitacionTitulo}>Instalar Vesta</Text>
              <Text variant="caption">Abrila desde tu pantalla de inicio, como una app</Text>
            </View>
          </Pressable>
        ) : null}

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
              {'\n'}
              {'\n'}
              Cualquier error o sugerencia puede ser reportada a través de este email:{' '}
              <Text onPress={() => void Linking.openURL(`mailto:${EMAIL}`)}>
                {EMAIL}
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

            {/* Tiene que poder encontrarse también después de registrarse: es
                lo que revisan las tiendas y donde se explica cómo borrar la cuenta. */}
            <Pressable
              accessibilityRole="link"
              onPress={() => void Linking.openURL(PRIVACIDAD_URL)}
              style={({ pressed }) => [styles.politica, pressed && styles.pressed]}
            >
              <Text style={styles.politicaTexto}>Política de privacidad</Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setPasswordBorrar('');
                setErrorBorrar(null);
                setBorrando(true);
              }}
              style={({ pressed }) => [styles.politica, pressed && styles.pressed]}
            >
              <Text style={styles.borrarCuentaTexto}>Borrar mi cuenta</Text>
            </Pressable>
          </View>
        </View>
      </FormScreen>

      <BottomSheet visible={pasosIOS} onClose={() => setPasosIOS(false)} title="Instalar Vesta">
        <Text variant="caption">
          En iPhone y iPad se instala desde el navegador, en dos pasos:
        </Text>
        <PasosIOS />
        <Button title="Entendido" onPress={() => setPasosIOS(false)} />
      </BottomSheet>

      <BottomSheet
        visible={borrando}
        onClose={() => setBorrando(false)}
        title="Borrar mi cuenta"
      >
        <View style={styles.hojaBorrar}>
          <View style={styles.avisoBorrar}>
            <TriangleAlert size={sizes.iconMd} color={colors.danger} />
            <Text style={styles.avisoBorrarTexto}>
              Esto no se puede deshacer. Se borran tu perfil y tus datos.
            </Text>
          </View>

          <Text variant="caption">
            {(household.data?.members.length ?? 1) > 1
              ? 'Tu hogar sigue existiendo para el resto de los miembros; vos dejás de verlo.'
              : 'Como estás sola en tu hogar, también se borran tu despensa, tus listas y tus recetas.'}
          </Text>

          {tienePassword ? (
            <Input
              label="Confirmá con tu contraseña"
              value={passwordBorrar}
              onChangeText={setPasswordBorrar}
              secureToggle
              autoCapitalize="none"
            />
          ) : (
            <Text variant="caption">
              {googleDisponible
                ? 'Tu cuenta es de Google: para confirmar, volvé a elegir tu cuenta de Google.'
                : 'Tu cuenta es de Google y desde acá no se puede confirmar con Google. Borrala desde la versión web, o cerrá sesión y definí una contraseña con "¿Olvidaste tu contraseña?".'}
            </Text>
          )}

          {errorBorrar ? (
            <Text variant="caption" color={colors.danger}>
              {errorBorrar}
            </Text>
          ) : null}

          {tienePassword ? (
            <Button
              title="Borrar mi cuenta"
              variant="danger"
              loading={borrandoAhora}
              disabled={!passwordBorrar}
              onPress={() => void onBorrarCuenta()}
            />
          ) : googleDisponible ? (
            <GoogleSignInButton
              title="Confirmar con Google y borrar"
              onIdToken={onBorrarConGoogle}
              onError={setErrorBorrar}
            />
          ) : null}
          <Button title="Cancelar" variant="secondary" onPress={() => setBorrando(false)} />
        </View>
      </BottomSheet>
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

const AVATAR = 64;

const styles = StyleSheet.create({
  content: {
    // FormScreen trae 32 por defecto (las pantallas de auth); estos diseños
    // piden 24, así que se pisa acá.
    paddingHorizontal: spacing.screen,
    // El header flota por encima: hay que dejarle el lugar.
    paddingTop: ALTO_HEADER + spacing.md,
    gap: spacing['4xl'],
  },
  avatar: {
    alignSelf: 'center',
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.xl,
    color: colors.textSoft,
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
  invitacion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing['3xl'],
    backgroundColor: colors.brandSoft,
    borderRadius: radii.button,
    padding: spacing['3xl'],
  },
  invitacionIcono: {
    width: sizes.avatar,
    height: sizes.avatar,
    borderRadius: sizes.avatar / 2,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  invitacionTexto: {
    flex: 1,
    gap: spacing.xxs,
  },
  invitacionTitulo: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.base,
    color: colors.text,
  },
  hogar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing['3xl'],
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.button,
    padding: spacing['3xl'],
    ...shadows.card,
  },
  hogarIcono: {
    width: sizes.avatar,
    height: sizes.avatar,
    borderRadius: sizes.avatar / 2,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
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
  politica: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  borrarCuentaTexto: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.chip,
    color: colors.danger,
    textDecorationLine: 'underline',
  },
  hojaBorrar: {
    gap: spacing['3xl'],
  },
  avisoBorrar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
    backgroundColor: '#fee2e2',
    borderRadius: radii.xl,
    padding: spacing['3xl'],
  },
  avisoBorrarTexto: {
    flex: 1,
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.chip,
    lineHeight: fontSizes.chip * 1.4,
    color: colors.danger,
  },
  unirmeFila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  politicaTexto: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.chip,
    color: colors.textSoft,
    textDecorationLine: 'underline',
  },
  pressed: {
    opacity: 0.6,
  },
});
