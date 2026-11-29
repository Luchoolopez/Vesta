import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Sparkles } from 'lucide-react-native';
import { Text } from '@/components/ui';
import { colors, fonts, fontSizes, radii, shadows, spacing } from '@/theme';

/** Mensajes que rotan mientras la IA arma la semana. */
const MENSAJES = [
  'Calculando tus porciones…',
  'Mirando lo que hay en tu despensa…',
  'Variando las comidas de cada día…',
  'Armando los 7 días…',
];

/**
 * La IA tarda varios segundos en armar el plan: se va contando qué está
 * haciendo para que no parezca que la app se colgó.
 */
export function GeneratingCard() {
  const [i, setI] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setI((n) => (n + 1) % MENSAJES.length), 2800);
    return () => clearInterval(id);
  }, []);

  return (
    <View style={styles.card} accessibilityLiveRegion="polite">
      <View style={styles.icono}>
        <Sparkles size={40} color={colors.brand} />
      </View>
      <Text style={styles.titulo}>Armando tu semana</Text>
      <ActivityIndicator color={colors.brand} />
      <Text style={styles.texto}>{MENSAJES[i]}</Text>
      <Text style={styles.nota}>Puede tardar hasta un minuto.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    gap: spacing['3xl'],
    padding: spacing.screen,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.illustrationLg,
    ...shadows.card,
  },
  icono: {
    width: 88,
    height: 88,
    borderRadius: radii.illustrationLg,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titulo: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.xl,
    color: colors.text,
  },
  texto: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.sm,
    color: colors.textMuted,
    textAlign: 'center',
  },
  nota: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.badge,
    color: colors.textSubtle,
  },
});
