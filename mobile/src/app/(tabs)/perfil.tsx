import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, Card, Screen, Text } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { useHousehold } from '@/hooks/useHousehold';
import { colors, spacing } from '@/theme';

export default function Perfil() {
  const { user, signOut } = useAuth();
  const household = useHousehold();

  // Al cerrar sesión, el navegador raíz vuelve solo al grupo (auth).
  const onSignOut = () => void signOut();

  return (
    <Screen edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text variant="title">Perfil</Text>

        <Card>
          <Text variant="badge">CUENTA</Text>
          <Text variant="chip">{user?.nombre ?? '—'}</Text>
          <Text variant="caption">{user?.email ?? '—'}</Text>
        </Card>

        <Card>
          <Text variant="badge">HOGAR</Text>
          <Text variant="chip">{household.data?.nombre ?? '—'}</Text>
          <View style={styles.members}>
            {household.data?.members.map((m) => (
              <Text key={m.id} variant="caption">
                {m.nombre} · {m.rolHogar === 'owner' ? 'dueño' : 'miembro'}
              </Text>
            ))}
          </View>
        </Card>

        <Button title="Cerrar sesión" variant="secondary" onPress={onSignOut} />

        <Text variant="badge" color={colors.textSubtle} style={styles.footer}>
          Vesta · versión de desarrollo
        </Text>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.xl,
    paddingBottom: spacing['5xl'],
    gap: spacing.xl,
  },
  members: {
    gap: spacing.xs,
  },
  footer: {
    textAlign: 'center',
    marginTop: spacing.xl,
  },
});
