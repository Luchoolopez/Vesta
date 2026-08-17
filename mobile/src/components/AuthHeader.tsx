import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui';
import { colors, fonts, fontSizes, spacing } from '@/theme';

/** Encabezado compartido por login y registro: wordmark + subtítulo. */
export function AuthHeader({ subtitle }: { subtitle: string }) {
  return (
    <View style={styles.header}>
      <Text style={styles.wordmark}>vesta</Text>
      <Text variant="subtitle">{subtitle}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    gap: spacing.md,
    paddingTop: spacing['5xl'],
    paddingBottom: spacing['3xl'],
  },
  wordmark: {
    fontFamily: fonts.display,
    fontSize: fontSizes.wordmark,
    color: colors.text,
    lineHeight: 76,
  },
});
