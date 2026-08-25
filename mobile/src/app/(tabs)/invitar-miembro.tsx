import { useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Check, Mail, UserPlus, UserX } from 'lucide-react-native';
import {
  ALTO_HEADER,
  BottomSheet,
  Button,
  ConfirmDialog,
  Input,
  Screen,
  ScreenHeader,
  Text,
} from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useHeaderScroll } from '@/hooks/useHeaderScroll';
import { useHousehold } from '@/hooks/useHousehold';
import {
  useCancelInvitation,
  useInvitations,
  useInvite,
  useRemoveMember,
} from '@/hooks/useInvitations';
import { ApiError } from '@/api/client';
import type { Invitation, Miembro } from '@/api/auth.api';
import { colors, fonts, fontSizes, radii, shadows, sizes, spacing } from '@/theme';

/**
 * Colores de avatar del diseño. Se elige por posición y no al azar para que a
 * cada persona le toque siempre el mismo.
 */
const COLORES_AVATAR = ['#556e5d', '#7b8e81', '#9caf9f', '#a3b899'];

function iniciales(nombre: string, apellido?: string | null) {
  const letras = `${nombre.trim()[0] ?? ''}${apellido?.trim()[0] ?? ''}`;
  return letras.toUpperCase() || '?';
}

/** Gestión de familiares (`gestion-familiares` en Figma). */
export default function GestionFamiliares() {
  const { user } = useAuth();
  const { scrolled, scrollProps } = useHeaderScroll();

  const household = useHousehold();
  const invitations = useInvitations();
  const invite = useInvite();
  const cancelInvitation = useCancelInvitation();
  const removeMember = useRemoveMember();

  const [invitando, setInvitando] = useState(false);
  const [aQuitar, setAQuitar] = useState<Miembro | null>(null);
  const [nueva, setNueva] = useState<Invitation | null>(null);
  const [error, setError] = useState<string | null>(null);

  const miembros = household.data?.members ?? [];
  const pendientes = invitations.data ?? [];
  const soyAdmin = user?.rolHogar === 'owner';

  const onBack = () => (router.canGoBack() ? router.back() : router.replace('/perfil'));

  const onQuitar = async () => {
    if (!aQuitar) return;
    setError(null);
    try {
      await removeMember.mutateAsync(aQuitar.id);
      setAQuitar(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos sacar a esa persona');
      setAQuitar(null);
    }
  };

  return (
    <Screen edges={['top']}>
      <ScreenHeader
        title={household.data?.nombre ?? 'Mi hogar'}
        onBack={onBack}
        floating
        scrolled={scrolled}
      />

      <ScrollView
        {...scrollProps}
        contentContainerStyle={styles.contenido}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.subtitulo}>
          {miembros.length} {miembros.length === 1 ? 'miembro activo' : 'miembros activos'}
        </Text>

        <View style={styles.card}>
          <Text style={styles.cardTitulo}>Miembros de la familia</Text>

          {miembros.map((m, i) => (
            <View key={m.id} style={[styles.fila, i === miembros.length - 1 && styles.filaUltima]}>
              <View
                style={[styles.avatar, { backgroundColor: COLORES_AVATAR[i % COLORES_AVATAR.length] }]}
              >
                <Text style={styles.avatarTexto}>{iniciales(m.nombre, m.apellido)}</Text>
              </View>

              <View style={styles.info}>
                <View style={styles.nombreFila}>
                  <Text style={styles.nombre} numberOfLines={1}>
                    {[m.nombre, m.apellido].filter(Boolean).join(' ')}
                  </Text>
                  <View style={[styles.rol, m.rolHogar === 'owner' && styles.rolAdmin]}>
                    <Text style={[styles.rolTexto, m.rolHogar === 'owner' && styles.rolTextoAdmin]}>
                      {m.rolHogar === 'owner' ? 'Administrador' : 'Miembro'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.email} numberOfLines={1}>
                  {m.email}
                </Text>
              </View>

              {/* Solo quien administra puede sacar, y nunca a sí misma. */}
              {soyAdmin && m.id !== user?.id ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Sacar a ${m.nombre} del hogar`}
                  hitSlop={6}
                  onPress={() => setAQuitar(m)}
                  style={({ pressed }) => [styles.quitar, pressed && styles.pressed]}
                >
                  <UserX size={sizes.iconSm} color={colors.textSoft} />
                </Pressable>
              ) : null}
            </View>
          ))}
        </View>

        {pendientes.length > 0 ? (
          <View style={styles.seccion}>
            <Text style={styles.seccionTitulo}>Invitaciones pendientes</Text>

            {pendientes.map((inv) => (
              <Pressable
                key={inv.id}
                accessibilityRole="button"
                accessibilityLabel={`Compartir código de ${inv.nombre ?? inv.email}`}
                onPress={() =>
                  void Share.share({
                    message:
                      'Te invité a nuestro hogar en Vesta 🏡 Abrí la app y entrá a tu perfil: ' +
                      'ahí te va a aparecer la invitación para aceptar.',
                  }).catch(() => setError('No pudimos abrir el menú de compartir'))
                }
                style={({ pressed }) => [styles.pendiente, pressed && styles.pressed]}
              >
                <View style={styles.sobre}>
                  <Mail size={sizes.iconSm} color={colors.brand} />
                </View>

                <View style={styles.info}>
                  <Text style={styles.pendienteNombre} numberOfLines={1}>
                    {inv.nombre ?? inv.email}
                  </Text>
                  <Text style={styles.email} numberOfLines={1}>
                    {inv.email}
                  </Text>
                </View>

                <View style={styles.badgePendiente}>
                  <Text style={styles.badgePendienteTexto}>Pendiente</Text>
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Cancelar invitación a ${inv.email}`}
                  hitSlop={6}
                  onPress={() => void cancelInvitation.mutateAsync(inv.id)}
                  style={({ pressed }) => [styles.quitar, pressed && styles.pressed]}
                >
                  <UserX size={sizes.iconSm} color={colors.textSoft} />
                </Pressable>
              </Pressable>
            ))}
          </View>
        ) : null}

        {error ? (
          <Text variant="caption" color={colors.danger} style={styles.centrado}>
            {error}
          </Text>
        ) : null}

        {soyAdmin ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setNueva(null);
              setError(null);
              setInvitando(true);
            }}
            style={({ pressed }) => [styles.invitar, pressed && styles.pressed]}
          >
            <UserPlus size={sizes.iconMd} color={colors.textOnBrand} />
            <Text style={styles.invitarTexto}>Invitar nuevo miembro</Text>
          </Pressable>
        ) : (
          <Text variant="caption" style={styles.centrado}>
            Solo quien administra el hogar puede invitar o sacar miembros.
          </Text>
        )}
      </ScrollView>

      <HojaInvitar
        visible={invitando}
        creada={nueva}
        guardando={invite.isPending}
        onClose={() => setInvitando(false)}
        onSubmit={async (values) => {
          setError(null);
          try {
            setNueva(await invite.mutateAsync(values));
          } catch (err) {
            setError(err instanceof ApiError ? err.message : 'No pudimos crear la invitación');
            setInvitando(false);
          }
        }}
      />

      <ConfirmDialog
        visible={aQuitar !== null}
        title={`¿Sacar a ${aQuitar?.nombre} del hogar?`}
        message="Va a dejar de ver esta despensa y va a empezar con un hogar propio y vacío. Sus datos no se borran."
        confirmLabel="Sacar del hogar"
        destructive
        onConfirm={() => void onQuitar()}
        onCancel={() => setAQuitar(null)}
      />
    </Screen>
  );
}

/** Hoja para invitar: email + nombre opcional, y después el código a compartir. */
function HojaInvitar({
  visible,
  creada,
  guardando,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  creada: Invitation | null;
  guardando: boolean;
  onClose: () => void;
  onSubmit: (values: { email: string; nombre?: string | null }) => void;
}) {
  const [email, setEmail] = useState('');
  const [nombre, setNombre] = useState('');

  if (creada) {
    return (
      <BottomSheet visible={visible} onClose={onClose} title="Invitación enviada">
        <View style={styles.hoja}>
          <View style={styles.listoCaja}>
            <Check size={sizes.iconXl} color={colors.brand} />
            <Text style={styles.listoTexto}>
              A {creada.nombre ?? creada.email} le va a aparecer la invitación en su perfil de
              Vesta. No tiene que hacer nada más que aceptarla.
            </Text>
          </View>

          <Button
            title="Avisarle"
            onPress={() =>
              void Share.share({
                message:
                  `Te invité a nuestro hogar en Vesta 🏡 Abrí la app y entrá a tu perfil: ` +
                  'ahí te va a aparecer la invitación para aceptar.',
              }).catch(() => undefined)
            }
          />

          {/* El código solo hace falta si se la invitó a un correo distinto del
              de su cuenta: ahí no hay match por email y no le aparece sola. */}
          <View style={styles.respaldo}>
            <Text style={styles.respaldoTitulo}>¿No le aparece?</Text>
            <Text variant="caption">
              Puede ser que su cuenta use otro correo. Pasale este código y que lo ingrese desde
              Perfil → Unirme con un código.
            </Text>
            <Text selectable style={styles.codigoChico}>
              {creada.codigo}
            </Text>
          </View>

          <Button title="Listo" variant="secondary" onPress={onClose} />
        </View>
      </BottomSheet>
    );
  }

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Invitar nuevo miembro">
      <View style={styles.hoja}>
        <Input
          label="Correo electrónico"
          value={email}
          onChangeText={setEmail}
          placeholder="correo@ejemplo.com"
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <Input
          label="Cómo llamarle (opcional)"
          value={nombre}
          onChangeText={setNombre}
          placeholder="Tío Andrés"
          autoCapitalize="words"
        />

        <Button
          title="Enviar invitación"
          loading={guardando}
          disabled={!email.trim()}
          onPress={() => onSubmit({ email: email.trim(), nombre: nombre.trim() || null })}
        />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  contenido: {
    paddingHorizontal: spacing.screen,
    paddingTop: ALTO_HEADER + spacing.md,
    paddingBottom: spacing['5xl'] * 2,
    gap: spacing.screen,
  },
  subtitulo: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.badge,
    color: colors.textSubtle,
    textAlign: 'center',
    marginTop: -spacing.xl,
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.illustration,
    padding: spacing['4xl'],
    gap: spacing.md,
    ...shadows.card,
  },
  cardTitulo: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.md,
    color: colors.text,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
    paddingVertical: spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  filaUltima: {
    borderBottomWidth: 0,
  },
  avatar: {
    width: sizes.avatar,
    height: sizes.avatar,
    borderRadius: sizes.avatar / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarTexto: {
    fontFamily: fonts.headingSemibold,
    fontSize: fontSizes.sm,
    color: colors.textOnBrand,
  },
  info: {
    flex: 1,
    gap: spacing.xxs,
  },
  nombreFila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flexWrap: 'wrap',
  },
  nombre: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.base,
    color: colors.text,
  },
  rol: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xxs,
    borderRadius: radii.xs,
    backgroundColor: colors.surfaceMuted,
  },
  rolAdmin: {
    backgroundColor: 'rgba(85, 110, 93, 0.08)',
  },
  rolTexto: {
    fontFamily: fonts.bodySemibold,
    fontSize: 10,
    color: colors.textMuted,
  },
  rolTextoAdmin: {
    color: colors.brand,
  },
  email: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.chip,
    color: colors.textSubtle,
  },
  quitar: {
    padding: spacing.md,
    borderRadius: radii.md,
  },
  seccion: {
    gap: spacing.xl,
  },
  seccionTitulo: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.base,
    color: colors.textMuted,
  },
  pendiente: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.button,
    padding: spacing['3xl'],
  },
  sobre: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pendienteNombre: {
    fontFamily: fonts.headingSemibold,
    fontSize: fontSizes.sm,
    color: colors.text,
  },
  badgePendiente: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.sm,
    backgroundColor: '#fef3c7',
  },
  badgePendienteTexto: {
    fontFamily: fonts.bodySemibold,
    fontSize: 11,
    color: '#b45309',
  },
  invitar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    backgroundColor: colors.brand,
    borderRadius: radii.input,
    padding: spacing['3xl'],
  },
  invitarTexto: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.md,
    color: colors.textOnBrand,
  },
  hoja: {
    gap: spacing['3xl'],
  },
  listoCaja: {
    alignItems: 'center',
    gap: spacing.xl,
    backgroundColor: colors.brandSoft,
    borderRadius: radii.button,
    padding: spacing['4xl'],
  },
  listoTexto: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.sm,
    lineHeight: fontSizes.sm * 1.5,
    color: colors.textMuted,
    textAlign: 'center',
  },
  respaldo: {
    gap: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing['3xl'],
  },
  respaldoTitulo: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.sm,
    color: colors.text,
  },
  codigoChico: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.lg,
    letterSpacing: 3,
    color: colors.brand,
    textAlign: 'center',
    paddingVertical: spacing.md,
  },
  centrado: {
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
});
