import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Scale, Trash2, TriangleAlert } from 'lucide-react-native';
import {
  ALTO_HEADER,
  Button,
  ConfirmDialog,
  EmptyState,
  Screen,
  ScreenHeader,
  Text,
} from '@/components/ui';
import { RegisterWeightSheet } from '@/components/diet/RegisterWeightSheet';
import { WeightChart } from '@/components/diet/WeightChart';
import { useHeaderScroll } from '@/hooks/useHeaderScroll';
import { useRemoveWeight, useWeight } from '@/hooks/useDiet';
import type { WeightEntry } from '@/api/diet.api';
import {
  cambioEsBueno,
  fechaCorta,
  formatearCambioKg,
  formatearKcal,
  formatearKg,
} from '@/utils/dieta';
import { colors, fonts, fontSizes, radii, shadows, sizes, spacing } from '@/theme';

/** Seguimiento del peso: resumen, evolución e historial. */
export default function Peso() {
  const { scrolled, scrollProps } = useHeaderScroll();
  const peso = useWeight();
  const borrar = useRemoveWeight();
  const [registrar, setRegistrar] = useState(false);
  const [aBorrar, setABorrar] = useState<WeightEntry | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const volver = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const d = peso.data;
  const bueno = d?.cambioKg != null ? cambioEsBueno(d.cambioKg, d.objetivo) : null;

  const confirmarBorrado = async () => {
    if (!aBorrar) return;
    const r = await borrar.mutateAsync(aBorrar.id);
    setABorrar(null);
    setAviso(
      r.objetivoCambio
        ? `Registro borrado. Tu objetivo diario volvió a ${formatearKcal(r.objetivoCambio.nuevo)} kcal.`
        : 'Registro borrado.',
    );
  };

  return (
    <Screen edges={['top']}>
      <ScreenHeader title="Tu peso" onBack={volver} floating scrolled={scrolled} />

      <ScrollView
        {...scrollProps}
        contentContainerStyle={styles.contenido}
        showsVerticalScrollIndicator={false}
      >
        {peso.isLoading ? (
          <ActivityIndicator color={colors.brand} style={styles.cargando} />
        ) : !d || d.registros.length === 0 ? (
          <EmptyState
            icon={<Scale size={50} color={colors.brand} />}
            title="Todavía no registraste tu peso"
            message="Anotalo una vez por semana y vas a ver cómo evoluciona."
            actionLabel="Registrar peso"
            onAction={() => setRegistrar(true)}
          />
        ) : (
          <>
            <View style={styles.stats}>
              <Stat label="Actual" valor={d.actual ? formatearKg(d.actual.pesoKg) : '—'} />
              <Stat
                label={d.inicial ? `Desde el ${fechaCorta(d.inicial.fecha)}` : 'Cambio'}
                valor={d.cambioKg !== null ? formatearCambioKg(d.cambioKg) : '—'}
                tono={bueno === null ? undefined : bueno ? 'bien' : 'mal'}
              />
              <Stat
                label="Ritmo semanal"
                valor={d.tendenciaSemanal !== null ? formatearCambioKg(d.tendenciaSemanal) : '—'}
              />
              <Stat label="IMC" valor={d.imc !== null ? String(d.imc).replace('.', ',') : '—'} />
            </View>

            {d.tendenciaSemanal === null ? (
              <Text variant="caption" style={styles.centrado}>
                El ritmo semanal aparece cuando tengas registros de al menos una semana.
              </Text>
            ) : null}

            {d.aviso ? (
              <View style={styles.aviso} accessibilityRole="alert">
                <TriangleAlert size={sizes.iconMd} color={colors.warning} />
                <Text style={styles.avisoTexto}>{d.aviso}</Text>
              </View>
            ) : null}

            <View style={styles.card}>
              <Text style={styles.cardTitulo}>Evolución</Text>
              <WeightChart registros={d.registros} />
            </View>

            <Button title="Registrar peso" onPress={() => setRegistrar(true)} />
            {aviso ? (
              <Text variant="caption" color={colors.brand} style={styles.centrado}>
                {aviso}
              </Text>
            ) : null}

            {/* El historial es también la vista de tabla del gráfico. */}
            <View style={styles.card}>
              <Text style={styles.cardTitulo}>Historial</Text>
              {[...d.registros].reverse().map((r, i, lista) => {
                const anterior = lista[i + 1];
                const diferencia = anterior ? r.pesoKg - anterior.pesoKg : null;
                return (
                  <View key={r.id} style={[styles.fila, i > 0 && styles.filaBorde]}>
                    <Text style={styles.filaFecha}>{fechaCorta(r.fecha)}</Text>
                    <Text style={styles.filaPeso}>{formatearKg(r.pesoKg)}</Text>
                    <Text style={styles.filaDiff}>
                      {diferencia !== null && diferencia !== 0 ? formatearCambioKg(diferencia) : ''}
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Borrar el registro del ${fechaCorta(r.fecha)}`}
                      onPress={() => setABorrar(r)}
                      hitSlop={10}
                    >
                      <Trash2 size={sizes.iconSm} color={colors.textSubtle} />
                    </Pressable>
                  </View>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>

      <RegisterWeightSheet
        visible={registrar}
        ultimoKg={d?.actual?.pesoKg ?? null}
        onClose={() => setRegistrar(false)}
        onSaved={(mensaje) => {
          setRegistrar(false);
          setAviso(mensaje);
        }}
      />

      <ConfirmDialog
        visible={aBorrar !== null}
        title="¿Borrar este registro?"
        message={aBorrar ? `${fechaCorta(aBorrar.fecha)} · ${formatearKg(aBorrar.pesoKg)}` : ''}
        destructive
        loading={borrar.isPending}
        onConfirm={() => void confirmarBorrado()}
        onCancel={() => setABorrar(null)}
      />
    </Screen>
  );
}

function Stat({ label, valor, tono }: { label: string; valor: string; tono?: 'bien' | 'mal' }) {
  return (
    <View style={[styles.stat, tono === 'bien' && styles.statBien, tono === 'mal' && styles.statMal]}>
      <Text style={styles.statValor}>{valor}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  contenido: {
    paddingTop: ALTO_HEADER + spacing.md,
    paddingHorizontal: spacing.screen,
    paddingBottom: spacing['5xl'],
    gap: spacing['3xl'],
  },
  cargando: {
    marginTop: spacing['5xl'],
  },
  centrado: {
    textAlign: 'center',
  },
  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  stat: {
    width: '48%',
    flexGrow: 1,
    gap: spacing.xxs,
    padding: spacing['3xl'],
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.button,
  },
  statBien: {
    backgroundColor: colors.brandSoft,
    borderColor: colors.brandSoft,
  },
  statMal: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accentSoft,
  },
  statValor: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.xl,
    color: colors.text,
  },
  statLabel: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.badge,
    color: colors.textSoft,
  },
  aviso: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing['3xl'],
    backgroundColor: colors.warningSoft,
    borderRadius: radii.xl,
  },
  avisoTexto: {
    flex: 1,
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.chip,
    lineHeight: fontSizes.chip * 1.4,
    color: colors.text,
  },
  card: {
    gap: spacing.xl,
    padding: spacing['3xl'],
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.button,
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
    paddingVertical: spacing.lg,
  },
  filaBorde: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  filaFecha: {
    width: 64,
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.sm,
    color: colors.textMuted,
  },
  filaPeso: {
    flex: 1,
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.sm,
    color: colors.text,
  },
  filaDiff: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.badge,
    color: colors.textSoft,
  },
});
