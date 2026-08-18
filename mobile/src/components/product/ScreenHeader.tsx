import { Pressable, StyleSheet, View } from 'react-native';
import { ArrowLeft } from 'lucide-react-native';
import { Text } from '@/components/ui';
import { colors, fonts, fontSizes, sizes, spacing } from '@/theme';

/** Encabezado con back y título centrado (pantallas de detalle/alta). */
export function ScreenHeader({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <View style={styles.header}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Volver"
        onPress={onBack}
        hitSlop={8}
        style={({ pressed }) => [styles.side, pressed && styles.pressed]}
      >
        <ArrowLeft size={sizes.iconLg} color={colors.text} />
      </Pressable>

      <Text style={styles.title}>{title}</Text>

      {/* Espaciador del mismo ancho que el back, para que el título quede centrado. */}
      <View style={styles.side} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.screen,
    paddingVertical: spacing['3xl'],
  },
  side: {
    width: sizes.iconLg,
    height: sizes.iconLg,
  },
  pressed: {
    opacity: 0.6,
  },
  title: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.lg,
    color: colors.text,
  },
});
