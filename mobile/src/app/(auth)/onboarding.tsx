import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { PantryIllustration } from '@/components/PantryIllustration';
import { Button, Screen, Text } from '@/components/ui';
import { colors, fonts, fontSizes, spacing } from '@/theme';
import { AuthHeader } from '@/components/AuthHeader';

/**
 * Pantalla de bienvenida (primer arranque). La app se presenta por lo central,
 * el plan de comidas, y la despensa como lo que lo hace posible.
 */
export default function Onboarding() {
  return (
    <Screen style={styles.screen}>
      <View style={styles.top}>
        <AuthHeader subtitle="Comé mejor con lo que tenés en casa" />
        <PantryIllustration />
      </View>

      <View style={styles.bottom}>
        <View style={styles.textGroup}>
          <Text style={styles.title}>Tu semana de comidas, resuelta</Text>
          <Text style={styles.body}>
            Te armamos un plan de comidas a tu medida, lo cruzamos con lo que tenés en casa y te
            decimos qué comprar. Sin desperdiciar nada.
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
