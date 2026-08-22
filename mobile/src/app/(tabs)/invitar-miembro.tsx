import { useState } from 'react';
import { Platform, Pressable, Share, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Share2, X } from 'lucide-react-native';
import { FormScreen } from '@/components/FormScreen';
import { Button, Input, Screen, ScreenHeader, Text } from '@/components/ui';
import { useHousehold } from '@/hooks/useHousehold';
import { useCancelInvitation, useInvitations, useInvite } from '@/hooks/useInvitations';
import { ApiError } from '@/api/client';
import type { Invitation } from '@/api/auth.api';
import { colors, fonts, fontSizes, radii, shadows, sizes, spacing } from '@/theme';

export default function InvitarMiembro() {
  const household = useHousehold();
  const invitations = useInvitations();
  const invite = useInvite();
  const cancelInvitation = useCancelInvitation();

  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [nueva, setNueva] = useState<Invitation | null>(null);

  const onBack = () => (router.canGoBack() ? router.back() : router.replace('/perfil'));

  const onInvitar = async () => {
    setError(null);

    if (!email.trim()) {
      setError('Escribí un correo electrónico');
      return;
    }

    try {
      setNueva(await invite.mutateAsync(email.trim()));
      setEmail('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos crear la invitación');
    }
  };

  const onCompartir = async (invitacion: Invitation) => {
    const mensaje =
      `Te invito a nuestro hogar en Vesta. Tu código es ${invitacion.codigo}. ` +
      'Creá tu cuenta en la app y usalo para unirte.';

    // En web `Share` no existe en todos los navegadores; ahí el código queda
    // igual visible en pantalla para copiarlo a mano.
    try {
      await Share.share({ message: mensaje });
    } catch {
      setError('No pudimos abrir el menú de compartir; copiá el código a mano');
    }
  };

  const pendientes = invitations.data ?? [];

  return (
    <Screen edges={['top']}>
      <ScreenHeader title="Agregar Miembro" onBack={onBack} />

      <FormScreen contentStyle={styles.content}>
        <View style={styles.card}>
          <Text style={styles.descripcion}>
            Ingresá el correo electrónico de la persona que querés invitar al hogar.
          </Text>

          <Input
            label="Correo Electrónico"
            value={email}
            onChangeText={setEmail}
            placeholder="correo@ejemplo.com"
            autoCapitalize="none"
            keyboardType="email-address"
          />

          {error ? (
            <Text variant="caption" color={colors.danger}>
              {error}
            </Text>
          ) : null}

          <Button
            title="Enviar Invitación"
            loading={invite.isPending}
            onPress={() => void onInvitar()}
          />

          <Text style={styles.nota}>
            Todavía no mandamos mails: compartile vos el código y lo usa al crear su cuenta.
          </Text>
        </View>

        {nueva ? (
          <View style={styles.codigoCard}>
            <Text variant="badge" color={colors.brand}>
              CÓDIGO PARA {nueva.email.toUpperCase()}
            </Text>

            <Text selectable style={styles.codigo}>
              {nueva.codigo}
            </Text>

            {Platform.OS !== 'web' ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => void onCompartir(nueva)}
                style={({ pressed }) => [styles.compartir, pressed && styles.pressed]}
              >
                <Share2 size={sizes.iconSm} color={colors.brand} />
                <Text style={styles.compartirTexto}>Compartir</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        <View style={styles.seccion}>
          <Text variant="badge">EN EL HOGAR</Text>
          {household.data?.members.map((m) => (
            <View key={m.id} style={styles.fila}>
              <View style={styles.filaTexto}>
                <Text variant="chip">{m.nombre}</Text>
                <Text variant="caption">{m.email}</Text>
              </View>
              <Text variant="caption" color={colors.textSoft}>
                {m.rolHogar === 'owner' ? 'dueño' : 'miembro'}
              </Text>
            </View>
          ))}
        </View>

        {pendientes.length > 0 ? (
          <View style={styles.seccion}>
            <Text variant="badge">INVITACIONES PENDIENTES</Text>
            {pendientes.map((inv) => (
              <View key={inv.id} style={styles.fila}>
                <View style={styles.filaTexto}>
                  <Text variant="chip">{inv.email}</Text>
                  <Text variant="caption">Código {inv.codigo}</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Cancelar invitación a ${inv.email}`}
                  hitSlop={8}
                  onPress={() => void cancelInvitation.mutateAsync(inv.id)}
                  style={({ pressed }) => (pressed ? styles.pressed : null)}
                >
                  <X size={sizes.iconLg} color={colors.textSoft} />
                </Pressable>
              </View>
            ))}
          </View>
        ) : null}
      </FormScreen>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    // El diseño usa 24; FormScreen trae 32 por defecto.
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.xl,
    gap: spacing['4xl'],
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.button,
    padding: spacing['4xl'],
    gap: spacing['4xl'],
    ...shadows.card,
  },
  descripcion: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.sm,
    lineHeight: fontSizes.sm * 1.5,
    color: colors.textSoft,
  },
  nota: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.badge,
    lineHeight: fontSizes.badge * 1.4,
    color: colors.textSubtle,
    textAlign: 'center',
  },
  codigoCard: {
    backgroundColor: colors.brandSoft,
    borderRadius: radii.button,
    padding: spacing['4xl'],
    gap: spacing.xl,
    alignItems: 'center',
  },
  codigo: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.title,
    letterSpacing: 4,
    color: colors.brand,
  },
  compartir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  compartirTexto: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.sm,
    color: colors.brand,
  },
  seccion: {
    gap: spacing.xl,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    paddingHorizontal: spacing['3xl'],
    paddingVertical: spacing['2xl'],
  },
  filaTexto: {
    gap: spacing.xxs,
    flex: 1,
  },
  pressed: {
    opacity: 0.6,
  },
});
