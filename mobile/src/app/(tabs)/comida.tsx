import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Check, ShoppingCart, CalendarDays, Shuffle } from 'lucide-react-native';
import { Button, Screen, Text } from '@/components/ui';
import { MomentoIcon } from '@/components/diet/MomentoIcon';
import { StockAviso } from '@/components/diet/StockAviso';
import { SwapMealSheet } from '@/components/diet/SwapMealSheet';
import type { MovimientoStock } from '@/api/diet.api';
import { useGenerateMealSteps, useMeal, useToggleMeal } from '@/hooks/useDiet';
import { ApiError } from '@/api/client';
import { MOMENTO_LABEL, DIAS_LARGOS } from '@/utils/dieta';
import { colors, fonts, fontSizes, radii, sizes, spacing } from '@/theme';

/**
 * Detalle de una comida del plan semanal.
 *
 * Mismo esqueleto que el detalle de receta IA, pero con la identidad verde de
 * la dieta, cantidades por ingrediente, macros y el botón de seguimiento. Los
 * pasos se piden a la IA la primera vez que se abre (ver diet.service).
 */
export default function ComidaDetalle() {
  const params = useLocalSearchParams<{ id?: string }>();
  const id = params.id ? Number(params.id) : null;
  const { data: comida, isLoading } = useMeal(id);
  const steps = useGenerateMealSteps();
  const toggle = useToggleMeal();
  const [movimiento, setMovimiento] = useState<MovimientoStock | null>(null);
  const cerrarMovimiento = useCallback(() => setMovimiento(null), []);
  const [cambiando, setCambiando] = useState(false);
  const [cambiada, setCambiada] = useState(false);

  // Se pide la receta una sola vez por apertura: si falla, que lo reintente la
  // persona con el botón, no un efecto en loop.
  const pedida = useRef<number | null>(null);
  useEffect(() => {
    if (!comida || comida.pasos?.length || pedida.current === comida.id) return;
    pedida.current = comida.id;
    steps.mutate(comida.id);
  }, [comida, steps]);

  const errorPasos = steps.error
    ? steps.error instanceof ApiError
      ? steps.error.message
      : 'No pudimos conectar con el servidor'
    : null;

  const faltan = comida?.ingredientes.filter((i) => !i.disponible).length ?? 0;

  return (
    <Screen edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          {comida ? (
            <MomentoIcon momento={comida.momento} size={48} color={colors.brand} />
          ) : null}

          <View style={styles.heroOverlay}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Volver"
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
              style={({ pressed }) => [styles.circleBack, pressed && styles.pressed]}
            >
              <ArrowLeft size={sizes.iconLg} color={colors.text} />
            </Pressable>

            {comida ? (
              <View style={styles.tag}>
                <CalendarDays size={12} color={colors.textOnBrand} />
                <Text style={styles.tagText}>
                  {DIAS_LARGOS[comida.dia]} · {MOMENTO_LABEL[comida.momento]}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        {isLoading ? (
          <ActivityIndicator color={colors.brand} style={styles.loader} />
        ) : !comida ? (
          <Text variant="caption" style={styles.empty}>
            No encontramos esa comida.
          </Text>
        ) : (
          <>
            <View style={styles.meta}>
              <Text variant="title">{comida.titulo}</Text>
              {comida.descripcion ? <Text variant="caption">{comida.descripcion}</Text> : null}

              <View style={styles.stats}>
                <Stat valor={`${comida.calorias}`} label="kcal" destacado />
                <Stat valor={`${comida.proteinasG} g`} label="Proteínas" />
                <Stat valor={`${comida.carbohidratosG} g`} label="Carbos" />
                <Stat valor={`${comida.grasasG} g`} label="Grasas" />
              </View>
              {comida.tiempoMinutos ? (
                <Text style={styles.tiempo}>
                  ⏱️ {comida.tiempoMinutos} min ·{' '}
                  {comida.porciones === 1 ? '1 porción' : `${comida.porciones} porciones`}
                  {comida.porciones > 1 ? ' (las calorías son por persona)' : ''}
                </Text>
              ) : null}
            </View>

            <View style={styles.section}>
              <View style={styles.sectionHead}>
                <Text style={styles.sectionTitle}>Ingredientes</Text>
                {faltan > 0 ? (
                  <Text style={styles.faltanTexto}>
                    Falta{faltan === 1 ? '' : 'n'} {faltan}
                  </Text>
                ) : (
                  <Text style={styles.okTexto}>Tenés todo</Text>
                )}
              </View>
              <View style={styles.ingList}>
                {comida.ingredientes.map((ing) => (
                  <View key={ing.nombre} style={styles.ingRow}>
                    <View style={[styles.ingCheck, !ing.disponible && styles.ingCheckFalta]}>
                      {ing.disponible ? (
                        <Check size={12} color={colors.brand} strokeWidth={3} />
                      ) : (
                        <ShoppingCart size={12} color={colors.accent} />
                      )}
                    </View>
                    <View style={styles.ingTexto}>
                      <Text style={styles.ingNombre}>{ing.nombre}</Text>
                      <Text style={styles.ingCantidad}>{ing.cantidadTexto}</Text>
                    </View>
                    <View style={[styles.ingBadge, !ing.disponible && styles.ingBadgeFalta]}>
                      <Text style={[styles.ingBadgeText, !ing.disponible && styles.ingBadgeTextFalta]}>
                        {ing.disponible ? 'En despensa' : 'Comprar'}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Preparación</Text>
              {comida.pasos?.length ? (
                <View style={styles.stepList}>
                  {comida.pasos.map((paso, i) => (
                    <View key={`${i}-${paso}`} style={styles.stepRow}>
                      <View style={styles.stepNum}>
                        <Text style={styles.stepNumText}>{i + 1}</Text>
                      </View>
                      <Text style={styles.stepText}>{paso}</Text>
                    </View>
                  ))}
                </View>
              ) : errorPasos ? (
                <View style={styles.pasosEstado}>
                  <Text variant="caption" color={colors.danger}>
                    {errorPasos}
                  </Text>
                  <Button
                    title="Reintentar"
                    variant="secondary"
                    loading={steps.isPending}
                    onPress={() => steps.mutate(comida.id)}
                  />
                </View>
              ) : (
                <View style={styles.pasosEstado}>
                  <ActivityIndicator color={colors.brand} />
                  <Text variant="caption">Escribiendo la receta paso a paso…</Text>
                </View>
              )}
            </View>

            <View style={styles.section}>
              <Button
                title={comida.completada ? 'Ya la comí · Deshacer' : 'Marcar como comida'}
                variant={comida.completada ? 'secondary' : 'primary'}
                icon={
                  <Check
                    size={sizes.iconMd}
                    color={comida.completada ? colors.brand : colors.textOnBrand}
                  />
                }
                onPress={() =>
                  toggle.mutate(
                    { id: comida.id, completada: !comida.completada },
                    { onSuccess: (r) => setMovimiento(r.stock) },
                  )
                }
              />
              {!comida.completada ? (
                <Text variant="caption" style={styles.notaStock}>
                  Al marcarla, descontamos de tu Alacena lo que usa la receta.
                </Text>
              ) : null}
              <StockAviso movimiento={movimiento} onClose={cerrarMovimiento} />

              {/* Ya comida, ya se descontó de la Alacena: no se ofrece cambiarla. */}
              {!comida.completada ? (
                <Button
                  title="Cambiar esta comida"
                  variant="ghost"
                  icon={<Shuffle size={sizes.iconMd} color={colors.brand} />}
                  onPress={() => {
                    setCambiada(false);
                    setCambiando(true);
                  }}
                />
              ) : null}
              {cambiada ? (
                <Text variant="caption" color={colors.brand} style={styles.notaStock}>
                  Listo, la cambiamos. Las calorías del día siguen iguales.
                </Text>
              ) : null}
            </View>
          </>
        )}
      </ScrollView>

      {comida ? (
        <SwapMealSheet
          visible={cambiando}
          comidaId={comida.id}
          titulo={comida.titulo}
          onClose={() => setCambiando(false)}
          onSwapped={() => {
            setCambiando(false);
            setCambiada(true);
            // La comida nueva viene sin receta: se vuelve a pedir.
            pedida.current = null;
            steps.reset();
          }}
        />
      ) : null}
    </Screen>
  );
}

function Stat({ valor, label, destacado }: { valor: string; label: string; destacado?: boolean }) {
  return (
    <View style={[styles.stat, destacado && styles.statDestacado]}>
      <Text style={[styles.statValor, destacado && styles.statValorDestacado]}>{valor}</Text>
      <Text style={[styles.statLabel, destacado && styles.statLabelDestacado]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingBottom: spacing['5xl'],
  },
  hero: {
    height: 200,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.screen,
    paddingVertical: spacing['3xl'],
  },
  circleBack: {
    width: sizes.avatar,
    height: sizes.avatar,
    borderRadius: sizes.avatar / 2,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
    backgroundColor: colors.brand,
    borderRadius: radii.illustration,
  },
  tagText: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.badge,
    color: colors.textOnBrand,
  },
  meta: {
    paddingTop: spacing['4xl'],
    paddingHorizontal: spacing.screen,
    gap: spacing.xl,
  },
  stats: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
  },
  statDestacado: {
    backgroundColor: colors.brand,
    borderColor: colors.brand,
  },
  statValor: {
    fontFamily: fonts.bodyBold,
    fontSize: fontSizes.sm,
    color: colors.text,
  },
  statValorDestacado: {
    color: colors.textOnBrand,
  },
  statLabel: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.tab,
    color: colors.textSoft,
  },
  statLabelDestacado: {
    color: colors.brandSoft,
  },
  tiempo: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.chip,
    color: colors.textMuted,
  },
  section: {
    paddingTop: spacing.screen,
    paddingHorizontal: spacing.screen,
    gap: spacing.xl,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.lg,
    color: colors.text,
  },
  faltanTexto: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.badge,
    color: colors.accent,
  },
  okTexto: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.badge,
    color: colors.brand,
  },
  ingList: {
    gap: spacing.md,
  },
  ingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: spacing.xl,
  },
  ingCheck: {
    width: 20,
    height: 20,
    borderRadius: radii.xs,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ingCheckFalta: {
    backgroundColor: colors.accentSoft,
  },
  ingTexto: {
    flex: 1,
    gap: spacing.xxs,
  },
  ingNombre: {
    fontFamily: fonts.bodyMedium,
    fontSize: fontSizes.sm,
    color: colors.text,
  },
  ingCantidad: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.badge,
    color: colors.textSoft,
  },
  ingBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    backgroundColor: colors.brandSoft,
    borderRadius: radii.sm,
  },
  ingBadgeFalta: {
    backgroundColor: colors.accentSoft,
  },
  ingBadgeText: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.badge,
    color: colors.brand,
  },
  ingBadgeTextFalta: {
    color: colors.accent,
  },
  pasosEstado: {
    alignItems: 'center',
    gap: spacing.xl,
    paddingVertical: spacing['3xl'],
  },
  stepList: {
    gap: spacing.xl,
  },
  stepRow: {
    flexDirection: 'row',
    gap: spacing.xl,
  },
  stepNum: {
    width: 24,
    height: 24,
    borderRadius: radii.xl,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumText: {
    fontFamily: fonts.bodyBold,
    fontSize: fontSizes.badge,
    color: colors.brand,
  },
  stepText: {
    flex: 1,
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.sm,
    lineHeight: fontSizes.sm * 1.4,
    color: colors.textMuted,
  },
  loader: {
    marginTop: spacing['5xl'],
  },
  notaStock: {
    textAlign: 'center',
  },
  empty: {
    textAlign: 'center',
    marginTop: spacing['5xl'],
  },
});
