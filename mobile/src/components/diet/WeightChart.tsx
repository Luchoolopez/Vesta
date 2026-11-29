import { useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';
import { Text } from '@/components/ui';
import type { WeightEntry } from '@/api/diet.api';
import { fechaCorta, formatearKg, marcasEjeKg } from '@/utils/dieta';
import { colors, fonts, fontSizes, spacing } from '@/theme';

export type WeightChartProps = {
  registros: WeightEntry[];
  /** Alto del área del gráfico. */
  alto?: number;
  /**
   * Versión mínima (sin ejes ni etiquetas) para la tarjeta del plan. Se lee
   * como tendencia; el detalle está en la pantalla de peso.
   */
  mini?: boolean;
};

const MARGEN_IZQ = 36; // etiquetas del eje Y
const MARGEN_DER = 44; // valor rotulado del último punto
const MARGEN_SUP = 12;
const MARGEN_INF = 22; // fechas del eje X
const RADIO = 4; // punto de 8 px
const ARO = 2; // separación del punto con la línea

const aDia = (fecha: string) => {
  const [a, m, d] = fecha.split('-').map(Number);
  return Date.UTC(a, m - 1, d) / 86_400_000;
};

/**
 * Evolución del peso: una sola serie, así que no lleva leyenda (el título de la
 * pantalla la nombra). Línea de 2 px en el color de marca, puntos de 8 px con
 * aro del color de la superficie, relleno suave al 10%, grilla de 1 px gris y
 * solo el último valor rotulado (lo demás, en el eje, al tocar un punto, y en
 * el historial de abajo, que es la vista de tabla).
 *
 * El eje X es por fecha y no por índice: pesarse dos veces en una semana y una
 * en la siguiente no tiene que verse como un ritmo parejo.
 */
export function WeightChart({ registros, alto = 180, mini = false }: WeightChartProps) {
  const [ancho, setAncho] = useState(0);
  const [elegido, setElegido] = useState<number | null>(null);

  const onLayout = (e: LayoutChangeEvent) => setAncho(e.nativeEvent.layout.width);

  if (registros.length === 0) return null;

  const izq = mini ? RADIO + ARO : MARGEN_IZQ;
  const der = mini ? RADIO + ARO : MARGEN_DER;
  const sup = mini ? RADIO + ARO : MARGEN_SUP;
  const inf = mini ? RADIO + ARO : MARGEN_INF;

  const pesos = registros.map((r) => r.pesoKg);
  const marcas = marcasEjeKg(Math.min(...pesos), Math.max(...pesos));
  const yMin = mini ? Math.min(...pesos) - 0.5 : marcas[0];
  const yMax = mini ? Math.max(...pesos) + 0.5 : marcas[marcas.length - 1];

  const dias = registros.map((r) => aDia(r.fecha));
  const xMin = Math.min(...dias);
  const xMax = Math.max(...dias);

  const anchoUtil = Math.max(ancho - izq - der, 1);
  const altoUtil = alto - sup - inf;
  const x = (dia: number) => (xMax === xMin ? izq + anchoUtil / 2 : izq + ((dia - xMin) / (xMax - xMin)) * anchoUtil);
  const y = (kg: number) => sup + (1 - (kg - yMin) / (yMax - yMin)) * altoUtil;

  const puntos = registros.map((r, i) => ({ ...r, px: x(dias[i]), py: y(r.pesoKg) }));
  const linea = puntos.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.px},${p.py}`).join(' ');
  const base = sup + altoUtil;
  const area =
    puntos.length > 1
      ? `${linea} L${puntos[puntos.length - 1].px},${base} L${puntos[0].px},${base} Z`
      : null;

  const ultimo = puntos[puntos.length - 1];
  const seleccionado = elegido !== null ? puntos[elegido] : null;

  const resumenAccesible = `Peso de ${fechaCorta(registros[0].fecha)} a ${fechaCorta(
    ultimo.fecha,
  )}: de ${formatearKg(registros[0].pesoKg)} a ${formatearKg(ultimo.pesoKg)}.`;

  return (
    <View onLayout={onLayout} style={{ height: alto + (mini ? 0 : 24) }}>
      {/* Lectura del punto tocado: arriba del gráfico, para que el dedo no la tape. */}
      {!mini ? (
        <Text style={styles.lectura} accessibilityLiveRegion="polite">
          {seleccionado
            ? `${fechaCorta(seleccionado.fecha)} · ${formatearKg(seleccionado.pesoKg)}`
            : 'Tocá un punto para ver el detalle'}
        </Text>
      ) : null}

      {ancho > 0 ? (
        <View>
          <Svg width={ancho} height={alto} accessibilityLabel={resumenAccesible} accessibilityRole="image">
            {!mini
              ? marcas.map((m) => (
                  <Line
                    key={`g${m}`}
                    x1={izq}
                    x2={ancho - der + RADIO}
                    y1={y(m)}
                    y2={y(m)}
                    stroke={colors.border}
                    strokeWidth={1}
                  />
                ))
              : null}
            {!mini
              ? marcas.map((m) => (
                  <SvgText
                    key={`t${m}`}
                    x={izq - 6}
                    y={y(m) + 4}
                    fontSize={fontSizes.tab}
                    fontFamily={fonts.bodyRegular}
                    fill={colors.textSubtle}
                    textAnchor="end"
                  >
                    {String(m).replace('.', ',')}
                  </SvgText>
                ))
              : null}

            {area ? <Path d={area} fill={colors.brand} fillOpacity={0.1} /> : null}
            {puntos.length > 1 ? (
              <Path
                d={linea}
                stroke={colors.brand}
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
                fill="none"
              />
            ) : null}

            {seleccionado ? (
              <Line
                x1={seleccionado.px}
                x2={seleccionado.px}
                y1={sup}
                y2={base}
                stroke={colors.textSubtle}
                strokeWidth={1}
              />
            ) : null}

            {(mini ? [ultimo] : puntos).map((p, i) => {
              const activo = seleccionado?.id === p.id;
              return (
                <Circle
                  key={p.id}
                  cx={p.px}
                  cy={p.py}
                  r={activo ? RADIO + 2 : RADIO}
                  fill={colors.brand}
                  stroke={colors.surface}
                  strokeWidth={ARO}
                  testID={`punto-${i}`}
                />
              );
            })}

            {!mini ? (
              <>
                {/* El último valor, rotulado a la derecha del punto (texto en tinta, no en el color de la serie). */}
                <SvgText
                  x={ultimo.px + RADIO + 6}
                  y={ultimo.py + 4}
                  fontSize={fontSizes.badge}
                  fontFamily={fonts.bodySemibold}
                  fill={colors.text}
                >
                  {String(ultimo.pesoKg).replace('.', ',')}
                </SvgText>
                <SvgText
                  x={izq}
                  y={alto - 4}
                  fontSize={fontSizes.tab}
                  fontFamily={fonts.bodyRegular}
                  fill={colors.textSubtle}
                >
                  {fechaCorta(registros[0].fecha)}
                </SvgText>
                {puntos.length > 1 ? (
                  <SvgText
                    x={ultimo.px}
                    y={alto - 4}
                    fontSize={fontSizes.tab}
                    fontFamily={fonts.bodyRegular}
                    fill={colors.textSubtle}
                    textAnchor="end"
                  >
                    {fechaCorta(ultimo.fecha)}
                  </SvgText>
                ) : null}
              </>
            ) : null}
          </Svg>

          {/* Zonas táctiles más anchas que el punto (el dedo no apunta a 8 px). */}
          {!mini
            ? puntos.map((p, i) => {
                const anterior = puntos[i - 1]?.px ?? izq;
                const siguiente = puntos[i + 1]?.px ?? ancho - der + RADIO;
                const desde = (anterior + p.px) / 2;
                const hasta = (p.px + siguiente) / 2;
                return (
                  <Pressable
                    key={`h${p.id}`}
                    accessibilityRole="button"
                    accessibilityLabel={`${fechaCorta(p.fecha)}, ${formatearKg(p.pesoKg)}`}
                    onPress={() => setElegido(elegido === i ? null : i)}
                    style={[
                      styles.zona,
                      {
                        left: i === 0 ? Math.max(0, p.px - 22) : desde,
                        width: Math.max(hasta - (i === 0 ? Math.max(0, p.px - 22) : desde), 24),
                        height: alto,
                      },
                    ]}
                  />
                );
              })
            : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  lectura: {
    height: 24,
    paddingLeft: MARGEN_IZQ,
    marginBottom: spacing.xxs,
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.chip,
    color: colors.textMuted,
  },
  zona: {
    position: 'absolute',
    top: 0,
  },
});
