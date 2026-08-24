import { useQuery } from '@tanstack/react-query';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import {
  History,
  Minus,
  Pencil,
  Plus,
  ReceiptText,
  ShoppingCart,
  Trash2,
  UserMinus,
  UserPlus,
} from 'lucide-react-native';
import { ALTO_HEADER, EmptyState, Screen, ScreenHeader, Text } from '@/components/ui';
import { useHeaderScroll } from '@/hooks/useHeaderScroll';
import { getActivity, type AccionActividad, type Movimiento } from '@/api/activity.api';
import { colors, fonts, fontSizes, radii, sizes, spacing } from '@/theme';

/** Ícono y color por tipo de movimiento. */
const ESTILO: Record<AccionActividad, { Icono: typeof Plus; color: string; fondo: string }> = {
  producto_creado: { Icono: Plus, color: colors.brand, fondo: colors.brandSoft },
  producto_editado: { Icono: Pencil, color: colors.textSoft, fondo: colors.surfaceMuted },
  producto_borrado: { Icono: Trash2, color: colors.danger, fondo: '#fee2e2' },
  stock_repuesto: { Icono: Plus, color: colors.brand, fondo: colors.brandSoft },
  stock_consumido: { Icono: Minus, color: colors.accent, fondo: colors.accentSoft },
  comprado: { Icono: ShoppingCart, color: colors.brand, fondo: colors.brandSoft },
  recibo_cargado: { Icono: ReceiptText, color: colors.brand, fondo: colors.brandSoft },
  miembro_entro: { Icono: UserPlus, color: colors.brand, fondo: colors.brandSoft },
  miembro_salio: { Icono: UserMinus, color: colors.textSoft, fondo: colors.surfaceMuted },
};

/** El texto se arma acá y no se guarda en la base: así se puede cambiar sin migrar nada. */
function describir(m: Movimiento): string {
  const cantidad = m.cantidad !== null ? ` (${m.cantidad})` : '';

  switch (m.accion) {
    case 'producto_creado':
      return `agregó ${m.objeto}`;
    case 'producto_editado':
      return `editó ${m.objeto}`;
    case 'producto_borrado':
      return `borró ${m.objeto}`;
    case 'stock_repuesto':
      return `repuso ${m.objeto}${cantidad}`;
    case 'stock_consumido':
      return `consumió ${m.objeto}${cantidad}`;
    case 'comprado':
      return `compró ${m.objeto}${cantidad}`;
    case 'recibo_cargado':
      return `cargó un recibo: ${m.objeto}`;
    case 'miembro_entro':
      return `${m.objeto} se sumó al hogar`;
    case 'miembro_salio':
      return `${m.objeto} salió del hogar`;
  }
}

/** "hace 5 minutos", "ayer", "el 12 de agosto". */
function cuando(fecha: string): string {
  const minutos = Math.floor((Date.now() - new Date(fecha).getTime()) / 60_000);

  if (minutos < 1) return 'recién';
  if (minutos < 60) return `hace ${minutos} min`;

  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `hace ${horas} h`;

  const dias = Math.floor(horas / 24);
  if (dias === 1) return 'ayer';
  if (dias < 7) return `hace ${dias} días`;

  return new Date(fecha).toLocaleDateString('es-AR', { day: 'numeric', month: 'long' });
}

/** Agrupa por día para que el listado se lea como una línea de tiempo. */
function agrupar(movimientos: Movimiento[]) {
  const grupos = new Map<string, Movimiento[]>();

  for (const m of movimientos) {
    const dia = new Date(m.fecha).toLocaleDateString('es-AR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
    grupos.set(dia, [...(grupos.get(dia) ?? []), m]);
  }

  return [...grupos.entries()];
}

/** Historial de movimientos del hogar. */
export default function Historial() {
  const { scrolled, scrollProps } = useHeaderScroll();

  const actividad = useQuery({
    queryKey: ['activity'],
    queryFn: () => getActivity(1),
  });

  const volver = () => (router.canGoBack() ? router.back() : router.replace('/perfil'));
  const movimientos = actividad.data?.data ?? [];

  return (
    <Screen edges={['top']}>
      <ScreenHeader title="Historial" onBack={volver} floating scrolled={scrolled} />

      <ScrollView
        {...scrollProps}
        contentContainerStyle={styles.contenido}
        showsVerticalScrollIndicator={false}
      >
        {actividad.isLoading ? (
          <ActivityIndicator color={colors.brand} style={styles.cargando} />
        ) : movimientos.length === 0 ? (
          <EmptyState
            icon={<History size={50} color={colors.brand} />}
            title="Todavía no hay movimientos"
            message="Acá vas a ver quién agregó, consumió o compró cada cosa del hogar."
          />
        ) : (
          agrupar(movimientos).map(([dia, delDia]) => (
            <View key={dia} style={styles.grupo}>
              <Text style={styles.dia}>{dia}</Text>

              {delDia.map((m) => {
                const { Icono, color, fondo } = ESTILO[m.accion];
                return (
                  <View key={m.id} style={styles.fila}>
                    <View style={[styles.icono, { backgroundColor: fondo }]}>
                      <Icono size={sizes.iconSm} color={color} />
                    </View>

                    <View style={styles.texto}>
                      <Text style={styles.descripcion}>
                        <Text style={styles.actor}>{m.actor}</Text> {describir(m)}
                      </Text>
                      <Text style={styles.hora}>{cuando(m.fecha)}</Text>
                    </View>
                  </View>
                );
              })}
            </View>
          ))
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  contenido: {
    paddingHorizontal: spacing.screen,
    paddingTop: ALTO_HEADER + spacing.md,
    paddingBottom: spacing['5xl'] * 2,
    gap: spacing.screen,
  },
  cargando: {
    marginTop: spacing['5xl'],
  },
  grupo: {
    gap: spacing.xl,
  },
  dia: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.badge,
    color: colors.textSubtle,
    textTransform: 'capitalize',
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.card,
    paddingHorizontal: spacing['3xl'],
    paddingVertical: spacing['2xl'],
  },
  icono: {
    width: sizes.iconBox,
    height: sizes.iconBox,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texto: {
    flex: 1,
    gap: spacing.xxs,
  },
  descripcion: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.sm,
    lineHeight: fontSizes.sm * 1.4,
    color: colors.textMuted,
  },
  actor: {
    fontFamily: fonts.bodySemibold,
    color: colors.text,
  },
  hora: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.badge,
    color: colors.textSubtle,
  },
});
