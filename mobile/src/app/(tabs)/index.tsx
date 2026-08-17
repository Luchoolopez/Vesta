import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import {
  Badge,
  Button,
  Card,
  Chip,
  Fab,
  IconBox,
  Input,
  LocationIcon,
  Screen,
  SearchBar,
  Text,
} from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { colors, spacing } from '@/theme';

const UBICACIONES = [
  { icono: 'fridge', nombre: 'Heladera', productCount: 12 },
  { icono: 'pantry', nombre: 'Almacén', productCount: 8 },
  { icono: 'freezer', nombre: 'Freezer', productCount: 6 },
  { icono: 'produce', nombre: 'Frutas y Verduras', productCount: 9 },
  { icono: 'spices', nombre: 'Especias', productCount: 7 },
  { icono: 'other', nombre: 'Otros', productCount: 5 },
];

/**
 * Muestrario del design system de Vesta.
 * Sirve para verificar visualmente los tokens y componentes base antes de
 * construir las pantallas reales. Se reemplaza cuando lleguen las pantallas.
 */
export default function DesignSystemShowcase() {
  const [selected, setSelected] = useState('fridge');
  const { user, signOut } = useAuth();

  const onSignOut = async () => {
    await signOut();
    router.replace('/(auth)/onboarding');
  };

  return (
    <Screen edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.hero}>
          <Text variant="wordmark">vesta</Text>
          <Text variant="subtitle">Tu despensa, inteligente</Text>
        </View>

        <Section title="Sesión">
          <Text variant="caption">Hola, {user?.nombre ?? 'invitado'}</Text>
          <Text variant="body">{user?.email ?? '—'}</Text>
          <Button title="Cerrar sesión" variant="secondary" onPress={onSignOut} />
        </Section>

        <Section title="Tipografía">
          <Text variant="title">Tu despensa</Text>
          <Text variant="label">Correo electrónico</Text>
          <Text variant="body">Texto de cuerpo (Outfit 15)</Text>
          <Text variant="caption">Hola, Casa de Sofía</Text>
        </Section>

        <Section title="Botones">
          <Button title="Iniciar sesión" onPress={() => {}} />
          <Button title="Crear cuenta" variant="secondary" onPress={() => {}} />
          <Button title="Cargando…" loading onPress={() => {}} />
          <Button title="Deshabilitado" disabled onPress={() => {}} />
        </Section>

        <Section title="Campos">
          <Input label="Correo electrónico" placeholder="hola@vesta.app" autoCapitalize="none" />
          <Input label="Contraseña" placeholder="••••••••" secureToggle />
          <Input label="Con error" placeholder="algo" error="Ese email ya está registrado" />
          <SearchBar />
        </Section>

        <Section title="Chips de ubicación">
          <View style={styles.row}>
            {UBICACIONES.slice(0, 4).map((u) => (
              <Chip
                key={u.icono}
                label={u.nombre}
                selected={selected === u.icono}
                onPress={() => setSelected(u.icono)}
                icon={
                  <LocationIcon
                    name={u.icono}
                    size={16}
                    color={selected === u.icono ? colors.textOnBrand : colors.text}
                  />
                }
              />
            ))}
          </View>
        </Section>

        <Section title="Tarjetas de ubicación">
          <View style={styles.grid}>
            {UBICACIONES.map((u) => (
              <Card key={u.icono} style={styles.gridItem} onPress={() => {}}>
                <View style={styles.cardTop}>
                  <IconBox>
                    <LocationIcon name={u.icono} />
                  </IconBox>
                  <Badge label={`${u.productCount} productos`} />
                </View>
                <Text variant="chip">{u.nombre}</Text>
              </Card>
            ))}
          </View>
        </Section>

        <Section title="Acción flotante">
          <Fab onPress={() => {}} />
        </Section>
      </ScrollView>
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text variant="caption" color={colors.textSubtle}>
        {title.toUpperCase()}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.screen,
    paddingBottom: spacing['5xl'],
    gap: spacing['5xl'],
  },
  hero: {
    alignItems: 'center',
    gap: spacing.md,
    paddingTop: spacing['4xl'],
  },
  section: {
    gap: spacing.xl,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xl,
  },
  gridItem: {
    // Dos columnas con 12 de gap dentro del padding de pantalla.
    width: '48%',
    flexGrow: 1,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
