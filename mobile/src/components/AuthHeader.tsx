import { StyleSheet, View } from 'react-native';
import { Logo, Text } from '@/components/ui';
import { spacing } from '@/theme';

/** Encabezado compartido por login y registro: wordmark + subtítulo. */
export function AuthHeader({ subtitle }: { subtitle: string }) {
  return (
    <View style={styles.header}>
      <Logo size={84} />
      <Text variant="subtitle">{subtitle}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    gap: spacing['3xl'],
    paddingTop: spacing['5xl'],
    paddingBottom: spacing['3xl'],
  },
});
