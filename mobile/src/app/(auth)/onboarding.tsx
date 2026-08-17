import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { PantryIllustration } from '@/components/PantryIllustration';
import { Button, Screen, Text } from '@/components/ui';
import { colors, fonts, fontSizes, spacing } from '@/theme';

/** Pantalla de bienvenida (primer arranque). */
export default function Onboarding() {
  return (
    <Screen style={styles.screen}>
      <View style={styles.top}>
        <Text style={styles.wordmark}>vesta</Text>
        <PantryIllustration />
      </View>

      <View style={styles.bottom}>
        <View style={styles.textGroup}>
          <Text style={styles.title}>Tu despensa, inteligente</Text>
          <Text style={styles.body}>
            Organiza tu stock, prevé faltantes de forma automática y descubre recetas sugeridas con
            lo que ya tienes.
          </Text>
        </View>

        <Button title="Empezar" onPress={() => router.push('/(auth)/register')} />

        <Button
          title="Ya tengo cuenta"
          variant="ghost"
          onPress={() => router.push('/(auth)/login')}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    justifyContent: 'space-between',
    paddingHorizontal: spacing['5xl'],
  },
  top: {
    alignItems: 'center',
    gap: spacing['5xl'],
    paddingTop: spacing['5xl'],
  },
  wordmark: {
    fontFamily: fonts.display,
    fontSize: fontSizes.wordmarkLg,
    color: colors.text,
    lineHeight: 108,
  },
  bottom: {
    gap: spacing['4xl'],
    paddingBottom: spacing['5xl'],
  },
  textGroup: {
    alignItems: 'center',
    gap: spacing.xl,
  },
  title: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.hero,
    color: colors.text,
    textAlign: 'center',
  },
  body: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.base,
    lineHeight: fontSizes.base * 1.5,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
