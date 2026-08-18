import { Image, StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui';
import { colors, radii, sizes, spacing } from '@/theme';

export type PantryHeaderProps = {
  /** Nombre del hogar ("Casa de Sofía"). */
  householdName?: string;
  avatarUrl?: string | null;
};

/** Encabezado de la despensa: saludo + avatar. */
export function PantryHeader({ householdName, avatarUrl }: PantryHeaderProps) {
  return (
    <View style={styles.header}>
      <View style={styles.greeting}>
        <Text variant="caption">{householdName ? `Hola, ${householdName}` : 'Hola'}</Text>
        <Text variant="title">Tu despensa</Text>
      </View>

      <View style={styles.avatar}>
        {avatarUrl ? <Image source={{ uri: avatarUrl }} style={styles.avatarImg} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.screen,
    paddingVertical: spacing.xl,
  },
  greeting: {
    gap: spacing.xxs,
  },
  avatar: {
    width: sizes.avatar,
    height: sizes.avatar,
    borderRadius: sizes.avatar / 2,
    backgroundColor: colors.avatarBg,
    overflow: 'hidden',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
    borderRadius: radii.illustration,
  },
});
