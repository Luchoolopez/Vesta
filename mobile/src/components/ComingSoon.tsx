import { StyleSheet, View } from 'react-native';
import { Screen, Text } from '@/components/ui';
import { spacing } from '@/theme';

/** Placeholder honesto para pantallas todavía no construidas. */
export function ComingSoon({ title, description }: { title: string; description: string }) {
  return (
    <Screen edges={['top']}>
      <View style={styles.container}>
        <Text variant="title">{title}</Text>
        <Text variant="caption" style={styles.text}>
          {description}
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing['5xl'],
    gap: spacing.xl,
  },
  text: {
    textAlign: 'center',
  },
});
