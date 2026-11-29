import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { House, Shield } from 'lucide-react-native';
import { PantryIllustration } from '@/components/PantryIllustration';
import { Button, Input, Logo, Screen, ScreenHeader, Text } from '@/components/ui';
import {
  useAcceptInvitation,
  usePreviewInvitation,
  useRejectInvitation,
} from '@/hooks/useInvitations';
import { ApiError } from '@/api/client';
import { colors, fonts, fontSizes, radii, shadows, sizes, spacing } from '@/theme';

const COLORES_AVATAR = ['#556e5d', '#7b8e81', '#9caf9f', '#a3b899'];

function iniciales(nombre: string, apellido?: string | null) {
  return `${nombre.trim()[0] ?? ''}${apellido?.trim()[0] ?? ''}`.toUpperCase() || '?';
}

/**
 * Invitación recibida (`modal-invitacion-recibida` en Figma).
 *
 * Muestra a qué hogar entra **antes** de aceptar. Aceptar cambia toda la
 * despensa que ve la persona, así que no puede ser un click a ciegas.
 */
export default function Invitacion() {
  const params = useLocalSearchParams<{ codigo?: string }>();

  /**
   * Normalmente el código llega por params: la invitación aparece sola en el
   * perfil porque el backend la busca por email. Se puede escribir a mano para
   * el caso en que la invitaron a una dirección distinta de la de su cuenta:
   * ahí no hay match por email y el código es la única forma de entrar.
   */
  const [escrito, setEscrito] = useState('');
  const [buscando, setBuscando] = useState<string | null>(params.codigo ?? null);
  const codigo = buscando;

  const preview = usePreviewInvitation(codigo);
  const aceptar = useAcceptInvitation();
  const rechazar = useRejectInvitation();
  const [error, setError] = useState<string | null>(null);

  const volver = () => (router.canGoBack() ? router.back() : router.replace('/perfil'));

  const onAceptar = async () => {
    if (!codigo) return;
    setError(null);
    try {
      await aceptar.mutateAsync(codigo);
      router.replace('/alacena');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos unirte al hogar');
    }
  };

  const onRechazar = async () => {
    if (!codigo) return;
    try {
      await rechazar.mutateAsync(codigo);
    } catch {
      // Si falla el rechazo no vale la pena trabar a la persona.
    }
    volver();
  };

  // Sin código no hay nada que previsualizar: se pide.
  if (!codigo) {
    return (
      <Screen edges={['top']}>
        <ScreenHeader title="Unirme a un hogar" onBack={volver} />

        <View style={styles.centro}>
          <Logo variant="wordmark" size={44} />
          <Text variant="caption" style={styles.centrado}>
            Si te invitaron a un correo distinto del de tu cuenta, la invitación no te aparece
            sola. Pedile el código a quien te invitó.
          </Text>

          <View style={styles.formCodigo}>
            <Input
              label="Código de invitación"
              value={escrito}
              onChangeText={(t) => setEscrito(t.toUpperCase())}
              placeholder="ABCD1234"
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={12}
            />
            <Button
              title="Buscar invitación"
              disabled={escrito.trim().length < 4}
              onPress={() => setBuscando(escrito.trim())}
            />
          </View>
        </View>
      </Screen>
    );
  }

  if (preview.isLoading) {
    return (
      <Screen>
        <View style={styles.centro}>
          <ActivityIndicator color={colors.brand} />
        </View>
      </Screen>
    );
  }

  if (preview.isError || !preview.data) {
    const mensaje =
      preview.error instanceof ApiError ? preview.error.message : 'No pudimos leer la invitación';

    return (
      <Screen>
        <View style={styles.centro}>
          <Logo size={72} />
          <Text variant="title" style={styles.centrado}>
            Invitación no disponible
          </Text>
          <Text variant="caption" style={styles.centrado}>
            {mensaje}
          </Text>
          <Button
            title="Probar con otro código"
            variant="secondary"
            onPress={() => {
              setEscrito('');
              setBuscando(null);
            }}
          />
          <Button title="Volver" variant="secondary" onPress={volver} />
        </View>
      </Screen>
    );
  }

  const { invitadoPor, hogar, dejaAtras } = preview.data;

  return (
    <Screen edges={['top']}>
      <ScrollView contentContainerStyle={styles.contenido} showsVerticalScrollIndicator={false}>
        <Logo size={72} />

        <View style={styles.ilustracion}>
          <PantryIllustration />
        </View>

        <View style={styles.card}>
          <View style={styles.encabezado}>
            <Text style={styles.titulo}>¡Te invitaron a un hogar!</Text>
            <Text style={styles.bajada}>
              {invitadoPor} te invitó a unirte a su grupo familiar en Vesta para compartir y
              organizar la alacena y la lista de compras juntos.
            </Text>
          </View>

          <View style={styles.hogar}>
            <View style={styles.hogarIzquierda}>
              <View style={styles.casa}>
                <House size={sizes.iconLg} color={colors.brand} />
              </View>
              <View style={styles.hogarMeta}>
                <Text style={styles.hogarNombre}>{hogar.nombre}</Text>
                <Text style={styles.hogarMiembros}>
                  {hogar.miembros.length}{' '}
                  {hogar.miembros.length === 1 ? 'miembro activo' : 'miembros activos'}
                </Text>
              </View>
            </View>

            <View style={styles.avatares}>
              {hogar.miembros.slice(0, 3).map((m, i) => (
                <View
                  key={m.id}
                  style={[
                    styles.avatar,
                    { backgroundColor: COLORES_AVATAR[i % COLORES_AVATAR.length] },
                    i > 0 && styles.avatarApilado,
                  ]}
                >
                  <Text style={styles.avatarTexto}>{iniciales(m.nombre, m.apellido)}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* No está en el diseño, pero unirse deja atrás la despensa propia y
              eso no se puede descubrir después de aceptar. */}
          {dejaAtras && dejaAtras.productos > 0 ? (
            <View style={styles.aviso}>
              <Text style={styles.avisoTexto}>
                Ojo: tu despensa actual tiene {dejaAtras.productos}{' '}
                {dejaAtras.productos === 1 ? 'producto' : 'productos'}. Al unirte vas a ver la del
                hogar nuevo
                {dejaAtras.quedaVacio ? ' y la tuya deja de estar a mano' : ''}.
              </Text>
            </View>
          ) : null}

          {error ? (
            <Text variant="caption" color={colors.danger} style={styles.centrado}>
              {error}
            </Text>
          ) : null}

          <View style={styles.acciones}>
            <Button
              title="Aceptar invitación"
              loading={aceptar.isPending}
              onPress={() => void onAceptar()}
            />

            <Pressable
              accessibilityRole="button"
              onPress={() => void onRechazar()}
              style={({ pressed }) => [styles.rechazar, pressed && styles.pressed]}
            >
              <Text style={styles.rechazarTexto}>Rechazar</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.info}>
          <Shield size={sizes.iconSm} color={colors.textSubtle} />
          <Text style={styles.infoTexto}>Unirte es gratis y podés salir cuando quieras</Text>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  contenido: {
    paddingHorizontal: spacing.screen,
    paddingTop: spacing['4xl'],
    paddingBottom: spacing['5xl'] * 2,
    alignItems: 'center',
    gap: spacing['5xl'],
  },
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xl,
    paddingHorizontal: spacing.screen,
  },
  ilustracion: {
    width: '100%',
    borderRadius: radii.illustration,
    overflow: 'hidden',
  },
  card: {
    width: '100%',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.illustrationLg,
    padding: spacing.screen,
    gap: spacing.screen,
    ...shadows.card,
  },
  encabezado: {
    gap: spacing.xl,
  },
  titulo: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.xl,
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
  hogar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xl,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.button,
    padding: spacing['3xl'],
  },
  hogarIzquierda: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
    flex: 1,
  },
  casa: {
    width: sizes.avatar,
    height: sizes.avatar,
    borderRadius: sizes.avatar / 2,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hogarMeta: {
    gap: spacing.xxs,
    flex: 1,
  },
  hogarNombre: {
    fontFamily: fonts.bodyBold,
    fontSize: fontSizes.base,
    color: colors.text,
  },
  hogarMiembros: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.badge,
    color: colors.textSubtle,
  },
  avatares: {
    flexDirection: 'row',
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarApilado: {
    marginLeft: -10,
  },
  avatarTexto: {
    fontFamily: fonts.bodySemibold,
    fontSize: 11,
    color: colors.textOnBrand,
  },
  aviso: {
    backgroundColor: colors.accentSoft,
    borderRadius: radii.xl,
    padding: spacing['3xl'],
  },
  avisoTexto: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.chip,
    lineHeight: fontSizes.chip * 1.5,
    color: colors.textMuted,
  },
  acciones: {
    gap: spacing['3xl'],
  },
  rechazar: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  rechazarTexto: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.base,
    color: colors.textSubtle,
  },
  info: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  infoTexto: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.badge,
    color: colors.textSubtle,
  },
  centrado: {
    textAlign: 'center',
  },
  formCodigo: {
    width: '100%',
    gap: spacing['3xl'],
  },
  pressed: {
    opacity: 0.6,
  },
});
