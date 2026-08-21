import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { AlertTriangle, BadgeAlert, ShoppingCart, Sparkles } from 'lucide-react-native';
import { EmptyState, Screen, ScreenHeader, Text } from '@/components/ui';
import { useAlerts } from '@/hooks/useAlerts';
import type { Alerta, TipoAlerta } from '@/api/alert.api';
import { colors, fonts, fontSizes, radii, sizes, spacing } from '@/theme';

/** Cada tipo de alerta tiene su ícono y su color, como en el diseño `2:451`. */
const ESTILO_POR_TIPO: Record<
  TipoAlerta,
  { Icon: typeof AlertTriangle; color: string; fondo: string }
> = {
  por_vencer: { Icon: AlertTriangle, color: colors.warning, fondo: colors.warningSoft },
  stock_bajo: { Icon: ShoppingCart, color: colors.accent, fondo: colors.accentSoft },
  receta: { Icon: Sparkles, color: colors.brand, fondo: colors.brandSoft },
};

function AlertItem({ alerta }: { alerta: Alerta }) {
  const { Icon, color, fondo } = ESTILO_POR_TIPO[alerta.tipo];

  return (
    <View style={styles.alert}>
      <View style={[styles.iconBox, { backgroundColor: fondo }]}>
        <Icon size={sizes.iconMd} color={color} />
      </View>
      <View style={styles.alertText}>
        <Text style={styles.alertTitle}>{alerta.titulo}</Text>
        <Text style={styles.alertDesc}>{alerta.descripcion}</Text>
      </View>
    </View>
  );
}

export default function Alertas() {
  const alerts = useAlerts();
  const alertas = alerts.data?.alertas ?? [];

  return (
    <Screen edges={['top']}>
      {/*
        El diseño pone un "Limpiar" a la derecha, pero no hay nada que limpiar:
        las alertas se derivan de la despensa, así que borrarlas las haría volver
        en el próximo refresh. Haría falta guardar los descartes en la base.
      */}
      <ScreenHeader title="Alertas e Insights" onBack={() => router.back()} />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={alerts.isRefetching && !alerts.isLoading}
            onRefresh={() => void alerts.refetch()}
            tintColor={colors.brand}
          />
        }
      >
        {alerts.isLoading ? (
          <ActivityIndicator color={colors.brand} style={styles.loader} />
        ) : (
          <>
            {alertas.length === 0 ? (
              <EmptyState
                icon={<BadgeAlert size={50} color={colors.warning} />}
                tone={colors.warningSoft}
                title="Sin alertas por ahora"
                message="Te avisaremos cuando un producto esté por vencer o cuando sea hora de reponer stock."
              />
            ) : (
              <View style={styles.alerts}>
                {alertas.map((alerta) => (
                  <AlertItem key={alerta.id} alerta={alerta} />
                ))}
              </View>
            )}

            {alerts.data?.tip ? (
              <View style={styles.tipBox}>
                <Text style={styles.tipHeader}>💡 Vesta tip del día</Text>
                <Text style={styles.tipBody}>{alerts.data.tip}</Text>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.screen,
    paddingVertical: spacing.xl,
    paddingBottom: spacing['5xl'],
    gap: spacing.xl,
  },
  alerts: {
    gap: spacing.xl,
  },
  alert: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.button,
    padding: spacing['3xl'],
    gap: spacing.xl,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertText: {
    flex: 1,
    gap: spacing.xs,
  },
  alertTitle: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.base,
    color: colors.text,
  },
  alertDesc: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.chip,
    lineHeight: fontSizes.chip * 1.4,
    color: colors.textMuted,
  },
  tipBox: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.button,
    padding: spacing['3xl'],
    gap: spacing.lg,
  },
  tipHeader: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.base,
    color: colors.text,
  },
  tipBody: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.chip,
    lineHeight: fontSizes.chip * 1.4,
    color: colors.textMuted,
  },
  loader: {
    marginTop: spacing['5xl'],
  },
});
