import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import {
  Archive,
  Bell,
  Camera,
  ChevronDown,
  Lightbulb,
  Salad,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Users,
  type LucideIcon,
} from 'lucide-react-native';
import { ALTO_HEADER, Screen, ScreenHeader, Text } from '@/components/ui';
import { useHeaderScroll } from '@/hooks/useHeaderScroll';
import { colors, fonts, fontSizes, radii, shadows, sizes, spacing } from '@/theme';

interface Seccion {
  id: string;
  Icono: LucideIcon;
  /** Color del ícono: verde para la dieta y el stock, terracota para la IA. */
  tono: 'brand' | 'accent';
  titulo: string;
  bajada: string;
  puntos: string[];
}

/**
 * Contenido de la ayuda. Está acá y no en el backend porque describe la app
 * tal cual se ve: si cambia una pantalla, se actualiza este texto en el mismo
 * cambio.
 */
const SECCIONES: Seccion[] = [
  {
    id: 'semana',
    Icono: Salad,
    tono: 'brand',
    titulo: 'Tu plan de comidas',
    bajada: 'Pestaña Comidas › Mi semana',
    puntos: [
      'Completá el cuestionario: edad, altura, peso, cuánto te movés, qué querés lograr, qué no te gusta y si tenés restricciones o alergias.',
      'Con esos datos calculamos tus calorías diarias con una fórmula estándar (Mifflin-St Jeor). Si sos menor de 18 o tenés bajo peso, no te armamos un plan para bajar.',
      'La IA arma 7 días con 3 o 4 comidas por día, aprovechando lo que ya tenés en la Alacena.',
      'Si cocinás para más personas, decilo en el cuestionario: las calorías siguen siendo las tuyas, pero las recetas, la lista de compras y lo que se descuenta de la Alacena vienen para todos.',
      'Tocá un día del calendario para ver sus comidas, y una comida para ver los ingredientes y la receta paso a paso.',
      'Cuando comas algo, tocá el círculo de la derecha: ves cuántas calorías llevás en el día y descontamos de tu Alacena lo que usó la receta (si te equivocás, destildala y se devuelve).',
      'Lo que tenés cargado por paquete, lata o botella no lo descontamos solos (no sabemos cuánto trae): te avisamos para que lo revises.',
      'Si armás el plan un sábado o domingo, empieza el lunes siguiente. Podés armar otra semana cuando quieras.',
      'Anotá tu peso una vez por semana desde la tarjeta «Tu peso»: vas a ver la evolución en un gráfico y, como las calorías dependen del peso, tu objetivo se actualiza solo para el próximo plan.',
      '¿Una comida no te convence? Abrila y tocá «Cambiar esta comida»: elegís si querés otra cosa, algo más rápido o algo con lo que tenés, y la cambiamos por otra con las mismas calorías.',
      'Para cambiar tus datos o preferencias, tocá el ícono de ajustes arriba a la derecha o entrá desde Perfil.',
    ],
  },
  {
    id: 'compras-plan',
    Icono: ShoppingCart,
    tono: 'brand',
    titulo: 'Qué comprar para tu semana',
    bajada: 'Comidas › “Te faltan X ingredientes”',
    puntos: [
      'Sumamos lo que necesitan las comidas de los 7 días y lo comparamos con tu Alacena.',
      'Ves la cantidad total de cada ingrediente (por ejemplo, “Pechuga de pollo, 1,1 kg”) y en cuántas comidas se usa.',
      'Destildá lo que no quieras comprar, elegí la lista y listo: aparece en la pestaña Lista.',
      'Lo que ya tenés anotado en alguna lista aparece marcado, para que no lo agregues dos veces.',
    ],
  },
  {
    id: 'recetas',
    Icono: Sparkles,
    tono: 'accent',
    titulo: 'Recetas con lo que tenés',
    bajada: 'Comidas › Con lo que tengo',
    puntos: [
      'Si no tenés plan o querés algo distinto, pedile recetas a la IA con los productos que hay hoy en tu Alacena.',
      'Cada receta te muestra cuántos de sus ingredientes ya tenés y cuáles faltan.',
      'Para cuidar el uso de la IA hay un límite de pedidos por hora.',
    ],
  },
  {
    id: 'alacena',
    Icono: Archive,
    tono: 'brand',
    titulo: 'Tu Alacena (el stock de tu casa)',
    bajada: 'Pestaña Alacena',
    puntos: [
      'Tus productos se ordenan por ubicación: Heladera, Almacén, Freezer, Frutas y Verduras, Especias y Otros. Podés crear las tuyas.',
      'Con el botón + agregás un producto. Si tiene código de barras, podés escanearlo para no escribir.',
      'A cada producto le podés poner una cantidad mínima y una fecha de vencimiento: con eso te avisamos cuándo reponer.',
      'Cuando usás algo, tocá el producto y bajale la cantidad: así el plan y las recetas saben qué tenés de verdad.',
    ],
  },
  {
    id: 'ticket',
    Icono: Camera,
    tono: 'brand',
    titulo: 'Cargar la compra con una foto',
    bajada: 'Botón de la cámara, en el centro de la barra',
    puntos: [
      'Sacale una o varias fotos al ticket del súper.',
      'La IA lee los productos, vos revisás y corregís lo que haga falta, y se suman a tu Alacena.',
    ],
  },
  {
    id: 'lista',
    Icono: ShoppingCart,
    tono: 'brand',
    titulo: 'Lista de compras',
    bajada: 'Pestaña Lista',
    puntos: [
      'Podés tener varias listas (“Súper”, “Verdulería”, “Asado del domingo”).',
      'Arriba aparecen sugerencias: lo que bajó de su mínimo o está por vencer. Pasalas a una lista para comprarlas.',
      'Al tachar algo elegís si sumarlo a la Alacena o solo marcarlo como comprado.',
      'Con el botón de compartir mandás la lista por WhatsApp o donde quieras.',
    ],
  },
  {
    id: 'alertas',
    Icono: Bell,
    tono: 'brand',
    titulo: 'Alertas',
    bajada: 'Campanita, arriba en Alacena',
    puntos: [
      'Te avisamos qué está por vencer, qué quedó bajo el mínimo y qué recetas podés cocinar con lo que tenés.',
      'También hay un consejo del día para aprovechar mejor la comida.',
    ],
  },
  {
    id: 'hogar',
    Icono: Users,
    tono: 'brand',
    titulo: 'Hogar compartido',
    bajada: 'Perfil › la tarjeta de tu hogar',
    puntos: [
      'Invitá a quienes viven con vos: les llega un código para unirse.',
      'Comparten la Alacena y las listas de compras, y ven el historial de quién agregó, usó o compró cada cosa.',
      'El plan de comidas es personal: cada persona tiene el suyo, aunque todos usen la misma Alacena.',
    ],
  },
  {
    id: 'privacidad',
    Icono: ShieldCheck,
    tono: 'brand',
    titulo: 'Tus datos y la IA',
    bajada: 'Qué se comparte y qué no',
    puntos: [
      'Tus datos del plan (peso, altura, objetivo) solo los ves vos, aunque compartas el hogar.',
      'Para armar recetas y planes, la IA (Google Gemini) recibe tus preferencias y los nombres de tus productos, nunca tu nombre ni tu email.',
      'El plan es orientativo y no reemplaza la consulta con un profesional de la nutrición.',
    ],
  },
];

/** Los cuatro pasos de una semana típica, para la tarjeta de arriba. */
const FLUJO = [
  { Icono: Salad, texto: 'Armás tu plan' },
  { Icono: ShoppingCart, texto: 'Comprás lo que falta' },
  { Icono: Archive, texto: 'Se suma a tu Alacena' },
  { Icono: Sparkles, texto: 'Cocinás y marcás' },
];

/** Pantalla "Cómo funciona": explica cada parte de la app (se entra desde Perfil). */
export default function Ayuda() {
  const { scrolled, scrollProps } = useHeaderScroll();
  // La primera sección arranca abierta: es lo central de la app.
  const [abiertas, setAbiertas] = useState<Set<string>>(new Set([SECCIONES[0].id]));

  const toggle = (id: string) =>
    setAbiertas((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const volver = () => (router.canGoBack() ? router.back() : router.replace('/perfil'));

  return (
    <Screen edges={['top']}>
      <ScreenHeader title="Cómo funciona" onBack={volver} floating scrolled={scrolled} />

      <ScrollView
        {...scrollProps}
        contentContainerStyle={styles.contenido}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.intro}>
          <Text style={styles.introTitulo}>Comé mejor con lo que tenés</Text>
          <Text style={styles.introTexto}>
            Vesta te arma un plan de comidas a tu medida y lo conecta con el stock de tu casa: sabés
            qué cocinar cada día y qué te falta comprar, sin desperdiciar.
          </Text>

          <View style={styles.flujo}>
            {FLUJO.map(({ Icono, texto }, i) => (
              <View key={texto} style={styles.flujoPaso}>
                <View style={styles.flujoIcono}>
                  <Icono size={sizes.iconMd} color={colors.brand} />
                </View>
                <Text style={styles.flujoTexto}>
                  {i + 1}. {texto}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {SECCIONES.map((s) => {
          const abierta = abiertas.has(s.id);
          const accent = s.tono === 'accent';
          return (
            <View key={s.id} style={styles.seccion}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: abierta }}
                onPress={() => toggle(s.id)}
                style={({ pressed }) => [styles.seccionHead, pressed && styles.pressed]}
              >
                <View style={[styles.seccionIcono, accent && styles.seccionIconoAccent]}>
                  <s.Icono size={sizes.iconMd} color={accent ? colors.accent : colors.brand} />
                </View>
                <View style={styles.seccionTextos}>
                  <Text style={styles.seccionTitulo}>{s.titulo}</Text>
                  <Text style={styles.seccionBajada}>{s.bajada}</Text>
                </View>
                <ChevronDown
                  size={sizes.iconMd}
                  color={colors.textSubtle}
                  style={abierta ? styles.chevronAbierto : undefined}
                />
              </Pressable>

              {abierta ? (
                <View style={styles.puntos}>
                  {s.puntos.map((p) => (
                    <View key={p} style={styles.punto}>
                      <View style={[styles.vineta, accent && styles.vinetaAccent]} />
                      <Text style={styles.puntoTexto}>{p}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          );
        })}

        <View style={styles.tip}>
          <Lightbulb size={sizes.iconMd} color={colors.warning} />
          <Text style={styles.tipTexto}>
            Consejo: mantené la Alacena al día (descontá lo que usás y cargá el ticket cuando
            volvés del súper). Cuanto más real sea tu stock, mejor te arma el plan y más exacta es
            la lista de compras.
          </Text>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  contenido: {
    paddingTop: ALTO_HEADER + spacing.md,
    paddingHorizontal: spacing.screen,
    paddingBottom: spacing['5xl'],
    gap: spacing.xl,
  },
  pressed: {
    opacity: 0.8,
  },
  intro: {
    gap: spacing.xl,
    padding: spacing['4xl'],
    backgroundColor: colors.brandSoft,
    borderRadius: radii.illustration,
    marginBottom: spacing.md,
  },
  introTitulo: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.xl,
    color: colors.text,
  },
  introTexto: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.sm,
    lineHeight: fontSizes.sm * 1.45,
    color: colors.textMuted,
  },
  flujo: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  flujoPaso: {
    width: '48%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
  },
  flujoIcono: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flujoTexto: {
    flex: 1,
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.badge,
    color: colors.text,
  },
  seccion: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.button,
    overflow: 'hidden',
    ...shadows.card,
  },
  seccionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
    padding: spacing['3xl'],
  },
  seccionIcono: {
    width: sizes.avatar,
    height: sizes.avatar,
    borderRadius: sizes.avatar / 2,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seccionIconoAccent: {
    backgroundColor: colors.accentSoft,
  },
  seccionTextos: {
    flex: 1,
    gap: spacing.xxs,
  },
  seccionTitulo: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.base,
    color: colors.text,
  },
  seccionBajada: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.badge,
    color: colors.textSoft,
  },
  chevronAbierto: {
    transform: [{ rotate: '180deg' }],
  },
  puntos: {
    gap: spacing.lg,
    paddingHorizontal: spacing['3xl'],
    paddingBottom: spacing['3xl'],
  },
  punto: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
  vineta: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 7,
    backgroundColor: colors.brand,
  },
  vinetaAccent: {
    backgroundColor: colors.accent,
  },
  puntoTexto: {
    flex: 1,
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.sm,
    lineHeight: fontSizes.sm * 1.45,
    color: colors.textMuted,
  },
  tip: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing['3xl'],
    backgroundColor: colors.warningSoft,
    borderRadius: radii.button,
    marginTop: spacing.md,
  },
  tipTexto: {
    flex: 1,
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.chip,
    lineHeight: fontSizes.chip * 1.45,
    color: colors.text,
  },
});
