import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import {
  CalendarDays,
  ChevronRight,
  ClipboardList,
  RefreshCw,
  Salad,
  ShoppingBasket,
  Sparkles,
  Target,
} from 'lucide-react-native';
import { Button, ConfirmDialog, Text } from '@/components/ui';
import {
  useGenerateMealPlan,
  useMealPlan,
  useNutritionProfile,
  useToggleMeal,
  useWeight,
} from '@/hooks/useDiet';
import { ApiError } from '@/api/client';
import type { MovimientoStock, NutritionProfile } from '@/api/diet.api';
import {
  OBJETIVO_LABEL,
  formatearKcal,
  personas,
  resumenDia,
  tituloDia,
  fechaDelDia,
} from '@/utils/dieta';
import { colors, fonts, fontSizes, radii, shadows, sizes, spacing } from '@/theme';
import { DaySummaryCard } from './DaySummaryCard';
import { GeneratingCard } from './GeneratingCard';
import { RegisterWeightSheet } from './RegisterWeightSheet';
import { WeightCard } from './WeightCard';
import { MealCard } from './MealCard';
import { PlanShoppingSheet } from './PlanShoppingSheet';
import { StockAviso } from './StockAviso';
import { WeekStrip } from './WeekStrip';

/**
 * Vista "Mi semana" de la pestaña Comidas.
 *
 * Tiene cuatro estados que guían a la persona paso a paso: sin perfil (invita
 * al cuestionario), con perfil pero sin plan (invita a generarlo), generando
 * (la IA tarda) y con plan (calendario + seguimiento + compras).
 *
 * Devuelve un fragmento y no una vista envuelta: la hoja y el diálogo tienen que
 * quedar como hijos directos de `Screen` (ver BottomSheet).
 */
export function WeeklyPlan() {
  const profile = useNutritionProfile();
  const plan = useMealPlan();
  const generate = useGenerateMealPlan();
  const toggle = useToggleMeal();
  const peso = useWeight();
  const [registrarPeso, setRegistrarPeso] = useState(false);
  const [avisoPeso, setAvisoPeso] = useState<string | null>(null);

  const [diaElegido, setDiaElegido] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmarRegenerar, setConfirmarRegenerar] = useState(false);
  const [comprasVisible, setComprasVisible] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  /** Lo que se movió en la Alacena con el último tilde. */
  const [movimiento, setMovimiento] = useState<MovimientoStock | null>(null);
  const cerrarMovimiento = useCallback(() => setMovimiento(null), []);

  const onGenerate = async () => {
    setError(null);
    setConfirmarRegenerar(false);
    try {
      const nuevo = await generate.mutateAsync();
      setDiaElegido(nuevo.hoy ?? 0);
    } catch (err) {
      // El backend devuelve mensajes claros para IA caída (503) y límite por hora (429).
      setError(err instanceof ApiError ? err.message : 'No pudimos conectar con el servidor');
    }
  };

  const refreshing = (plan.isRefetching || profile.isRefetching) && !plan.isLoading;
  const onRefresh = () => {
    void peso.refetch();
    void plan.refetch();
    void profile.refetch();
  };

  let contenido: React.ReactNode;
  if (profile.isLoading || plan.isLoading) {
    contenido = <ActivityIndicator color={colors.brand} style={styles.loader} />;
  } else if (generate.isPending) {
    contenido = <GeneratingCard />;
  } else if (!profile.data) {
    contenido = <Bienvenida />;
  } else if (!plan.data) {
    contenido = <SinPlan perfil={profile.data} onGenerate={() => void onGenerate()} />;
  } else {
    const p = plan.data;
    const dia = diaElegido ?? p.hoy ?? 0;
    const delDia = p.comidas.filter((c) => c.dia === dia);
    const { numero, mes } = fechaDelDia(p.semanaInicio, 0);

    contenido = (
      <>
        {!p.vigente ? (
          <View style={styles.vencido}>
            <CalendarDays size={sizes.iconLg} color={colors.warning} />
            <View style={styles.flex}>
              <Text style={styles.vencidoTitulo}>Este plan es de la semana del {numero} {mes}</Text>
              <Text variant="caption">Armá el de esta semana para seguir con tu dieta.</Text>
            </View>
          </View>
        ) : null}

        {p.vigente && p.hoy === null ? (
          <View style={styles.proximo}>
            <CalendarDays size={sizes.iconLg} color={colors.brand} />
            <View style={styles.flex}>
              <Text style={styles.vencidoTitulo}>Tu plan arranca el lunes {numero} {mes}</Text>
              <Text variant="caption">Aprovechá el finde para hacer las compras de la semana.</Text>
            </View>
          </View>
        ) : null}

        <WeekStrip
          semanaInicio={p.semanaInicio}
          comidas={p.comidas}
          seleccionado={dia}
          hoy={p.hoy}
          onSelect={setDiaElegido}
        />

        <DaySummaryCard
          titulo={tituloDia(p.semanaInicio, dia)}
          esHoy={dia === p.hoy}
          resumen={resumenDia(p.comidas, dia)}
          caloriasObjetivo={p.caloriasObjetivo}
        />

        <StockAviso movimiento={movimiento} onClose={cerrarMovimiento} />

        <View style={styles.comidas}>
          {delDia.map((c) => (
            <MealCard
              key={c.id}
              comida={c}
              onPress={() => router.push({ pathname: '/comida', params: { id: String(c.id) } })}
              onToggle={() =>
                toggle.mutate(
                  { id: c.id, completada: !c.completada },
                  { onSuccess: (r) => setMovimiento(r.stock) },
                )
              }
            />
          ))}
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setAviso(null);
            setComprasVisible(true);
          }}
          style={({ pressed }) => [styles.compras, pressed && styles.pressed]}
        >
          <View style={styles.comprasIcono}>
            <ShoppingBasket size={sizes.iconLg} color={p.faltantes > 0 ? colors.accent : colors.brand} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.comprasTitulo}>
              {p.faltantes > 0
                ? `Te faltan ${p.faltantes} ${p.faltantes === 1 ? 'ingrediente' : 'ingredientes'} para la semana`
                : 'Tenés todo para cumplir tu semana'}
            </Text>
            <Text variant="caption">
              {p.faltantes > 0
                ? p.porciones > 1
                  ? `Cantidades para ${personas(p.porciones)}. Mandalos a tu lista de compras`
                  : 'Revisalos y mandalos a tu lista de compras'
                : 'Lo comparamos con tu despensa'}
            </Text>
          </View>
          <ChevronRight size={sizes.iconMd} color={colors.textSubtle} />
        </Pressable>

        {aviso ? (
          <Text variant="caption" color={colors.brand} style={styles.centrado}>
            {aviso}
          </Text>
        ) : null}

        {peso.data ? (
          <WeightCard peso={peso.data} onRegistrar={() => setRegistrarPeso(true)} />
        ) : null}
        {avisoPeso ? (
          <Text variant="caption" color={colors.brand} style={styles.centrado}>
            {avisoPeso}
          </Text>
        ) : null}

        <View style={styles.acciones}>
          <Button
            title={p.vigente ? 'Armar otra semana' : 'Armar el plan de esta semana'}
            variant={p.vigente ? 'secondary' : 'primary'}
            icon={
              <RefreshCw size={sizes.iconMd} color={p.vigente ? colors.brand : colors.textOnBrand} />
            }
            onPress={() => (p.vigente ? setConfirmarRegenerar(true) : void onGenerate())}
          />
          <Button
            title="Editar mis preferencias"
            variant="ghost"
            onPress={() => router.push('/configurar-dieta')}
          />
        </View>

        <Text style={styles.disclaimer}>
          Plan orientativo generado con IA a partir de tus datos. No reemplaza la consulta con un
          profesional de la nutrición.
        </Text>
      </>
    );
  }

  return (
    <>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} />
        }
      >
        {contenido}

        {error ? (
          <Text variant="caption" color={colors.danger} style={styles.centrado}>
            {error}
          </Text>
        ) : null}
      </ScrollView>

      <RegisterWeightSheet
        visible={registrarPeso}
        ultimoKg={peso.data?.actual?.pesoKg ?? null}
        onClose={() => setRegistrarPeso(false)}
        onSaved={(mensaje) => {
          setRegistrarPeso(false);
          setAvisoPeso(mensaje);
        }}
      />

      <PlanShoppingSheet
        visible={comprasVisible}
        onClose={() => setComprasVisible(false)}
        onAdded={(agregados, lista) => {
          setComprasVisible(false);
          setAviso(
            agregados === 0
              ? `Ya estaba todo en «${lista}».`
              : `Listo: agregamos ${agregados} ${agregados === 1 ? 'ingrediente' : 'ingredientes'} a «${lista}».`,
          );
        }}
      />

      <ConfirmDialog
        visible={confirmarRegenerar}
        title="¿Armar otra semana?"
        message="Vamos a reemplazar el plan actual por uno nuevo. Lo que marcaste como comido se pierde."
        icon={<RefreshCw size={sizes.iconXl} color={colors.brand} />}
        confirmLabel="Armar otra"
        onConfirm={() => void onGenerate()}
        onCancel={() => setConfirmarRegenerar(false)}
      />
    </>
  );
}

/** Sin perfil: explica la sección y lleva al cuestionario. */
function Bienvenida() {
  const pasos = [
    { icono: ClipboardList, texto: 'Contanos tu edad, altura, peso y qué querés lograr' },
    { icono: CalendarDays, texto: 'Te armamos 3 o 4 comidas por día, para los 7 días' },
    { icono: ShoppingBasket, texto: 'Lo cruzamos con tu despensa y te decimos qué comprar' },
  ];

  return (
    <View style={styles.hero}>
      <View style={styles.heroIcono}>
        <Salad size={44} color={colors.brand} />
      </View>
      <Text style={styles.heroTitulo}>Tu plan de comidas semanal</Text>
      <Text style={styles.heroTexto}>
        Además de tu despensa, Vesta puede ayudarte a comer mejor con un plan hecho a tu medida.
      </Text>

      <View style={styles.pasos}>
        {pasos.map(({ icono: Icono, texto }, i) => (
          <View key={texto} style={styles.paso}>
            <View style={styles.pasoNumero}>
              <Text style={styles.pasoNumeroTexto}>{i + 1}</Text>
            </View>
            <Icono size={sizes.iconMd} color={colors.brand} />
            <Text style={styles.pasoTexto}>{texto}</Text>
          </View>
        ))}
      </View>

      <Button title="Empezar" onPress={() => router.push('/configurar-dieta')} />
      <Text style={styles.heroNota}>Te lleva menos de un minuto.</Text>
    </View>
  );
}

/** Con perfil pero sin plan todavía. */
function SinPlan({ perfil, onGenerate }: { perfil: NutritionProfile; onGenerate: () => void }) {
  return (
    <View style={styles.hero}>
      <View style={styles.heroIcono}>
        <Target size={40} color={colors.brand} />
      </View>
      <Text style={styles.heroTitulo}>Tu objetivo está listo</Text>
      <View style={styles.objetivo}>
        <Text style={styles.objetivoKcal}>{formatearKcal(perfil.caloriasObjetivo)} kcal</Text>
        <Text variant="caption">por día · {OBJETIVO_LABEL[perfil.calculo.objetivoAplicado]}</Text>
      </View>
      <Text style={styles.heroTexto}>
        Ahora armamos tu semana: {perfil.comidasPorDia} comidas por día
        {perfil.porciones > 1 ? `, con cantidades para ${personas(perfil.porciones)}` : ''},
        aprovechando lo que ya tenés en la despensa.
      </Text>
      <Button
        title="Armar mi semana"
        icon={<Sparkles size={sizes.iconMd} color={colors.textOnBrand} />}
        onPress={onGenerate}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.screen,
    paddingBottom: spacing['5xl'],
    gap: spacing['3xl'],
  },
  loader: {
    marginTop: spacing['5xl'],
  },
  flex: {
    flex: 1,
    gap: spacing.xxs,
  },
  centrado: {
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.85,
  },
  vencido: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
    padding: spacing['3xl'],
    backgroundColor: colors.warningSoft,
    borderRadius: radii.button,
  },
  proximo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
    padding: spacing['3xl'],
    backgroundColor: colors.brandSoft,
    borderRadius: radii.button,
  },
  vencidoTitulo: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.sm,
    color: colors.text,
  },
  comidas: {
    gap: spacing.xl,
  },
  compras: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
    padding: spacing['3xl'],
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.button,
    ...shadows.card,
  },
  comprasIcono: {
    width: sizes.avatar,
    height: sizes.avatar,
    borderRadius: sizes.avatar / 2,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  comprasTitulo: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.sm,
    color: colors.text,
  },
  acciones: {
    gap: spacing.xs,
  },
  disclaimer: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.tab,
    lineHeight: fontSizes.tab * 1.5,
    color: colors.textSubtle,
    textAlign: 'center',
  },
  hero: {
    alignItems: 'center',
    gap: spacing['3xl'],
    padding: spacing.screen,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.illustrationLg,
    ...shadows.card,
  },
  heroIcono: {
    width: 88,
    height: 88,
    borderRadius: radii.illustrationLg,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitulo: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.xl,
    color: colors.text,
    textAlign: 'center',
  },
  heroTexto: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.sm,
    lineHeight: fontSizes.sm * 1.45,
    color: colors.textMuted,
    textAlign: 'center',
  },
  heroNota: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.badge,
    color: colors.textSubtle,
  },
  pasos: {
    alignSelf: 'stretch',
    gap: spacing.md,
  },
  paso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
    padding: spacing.xl,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.xl,
  },
  pasoNumero: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pasoNumeroTexto: {
    fontFamily: fonts.bodyBold,
    fontSize: fontSizes.tab,
    color: colors.textOnBrand,
  },
  pasoTexto: {
    flex: 1,
    fontFamily: fonts.bodyMedium,
    fontSize: fontSizes.chip,
    color: colors.text,
  },
  objetivo: {
    alignItems: 'center',
    gap: spacing.xxs,
  },
  objetivoKcal: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.hero,
    color: colors.brand,
  },
});
