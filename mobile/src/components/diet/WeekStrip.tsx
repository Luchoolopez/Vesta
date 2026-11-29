import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui';
import type { PlanMeal } from '@/api/diet.api';
import { DIAS_CORTOS, DIAS_LARGOS, fechaDelDia } from '@/utils/dieta';
import { colors, fonts, fontSizes, radii, spacing } from '@/theme';

export type WeekStripProps = {
  semanaInicio: string;
  comidas: PlanMeal[];
  seleccionado: number;
  /** Índice de hoy, si el plan es de esta semana. */
  hoy: number | null;
  onSelect: (dia: number) => void;
};

/**
 * Calendario de la semana: 7 días en fila, con el progreso de cada uno.
 * Los puntitos de abajo son las comidas del día; se llenan al marcarlas.
 */
export function WeekStrip({ semanaInicio, comidas, seleccionado, hoy, onSelect }: WeekStripProps) {
  return (
    <View style={styles.row}>
      {DIAS_CORTOS.map((corto, dia) => {
        const { numero } = fechaDelDia(semanaInicio, dia);
        const delDia = comidas.filter((c) => c.dia === dia);
        const hechas = delDia.filter((c) => c.completada).length;
        const activo = dia === seleccionado;
        const esHoy = dia === hoy;

        return (
          <Pressable
            key={corto}
            accessibilityRole="button"
            accessibilityState={{ selected: activo }}
            accessibilityLabel={`${DIAS_LARGOS[dia]} ${numero}${esHoy ? ', hoy' : ''}: ${hechas} de ${delDia.length} comidas hechas`}
            onPress={() => onSelect(dia)}
            style={({ pressed }) => [
              styles.day,
              esHoy && !activo && styles.dayHoy,
              activo && styles.dayActivo,
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.corto, activo && styles.textoActivo]}>{corto}</Text>
            <Text style={[styles.numero, activo && styles.textoActivo]}>{numero}</Text>
            <View style={styles.dots}>
              {delDia.map((c) => (
                <View
                  key={c.id}
                  style={[
                    styles.dot,
                    activo && styles.dotActivo,
                    c.completada && (activo ? styles.dotHechoActivo : styles.dotHecho),
                  ]}
                />
              ))}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  day: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xxs,
    paddingVertical: spacing.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.xl,
  },
  dayHoy: {
    borderColor: colors.brand,
  },
  dayActivo: {
    backgroundColor: colors.brand,
    borderColor: colors.brand,
  },
  pressed: {
    opacity: 0.8,
  },
  corto: {
    fontFamily: fonts.bodyMedium,
    fontSize: fontSizes.tab,
    color: colors.textSoft,
  },
  numero: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.md,
    color: colors.text,
  },
  textoActivo: {
    color: colors.textOnBrand,
  },
  dots: {
    flexDirection: 'row',
    gap: 3,
    marginTop: spacing.xxs,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.border,
  },
  dotActivo: {
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
  },
  dotHecho: {
    backgroundColor: colors.brand,
  },
  dotHechoActivo: {
    backgroundColor: colors.textOnBrand,
  },
});
