import { Tabs } from 'expo-router';
import { Archive } from 'lucide-react-native';

import { colors } from '@/theme';

/**
 * Tabs de Vesta. Por ahora solo el muestrario del design system;
 * se reemplaza por Pantry / Lista / Recetas AI / Perfil al construir las pantallas.
 */
export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.textSubtle,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Design system',
          tabBarIcon: ({ color }) => <Archive size={22} color={color} />,
        }}
      />
    </Tabs>
  );
}
