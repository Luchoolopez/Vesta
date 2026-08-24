import { Tabs } from 'expo-router';
import { Archive, ShoppingCart, Sparkles, User } from 'lucide-react-native';

import { CameraTabButton } from '@/components/CameraTabButton';
import { colors, fonts, fontSizes, sizes } from '@/theme';

/** Bottom nav del diseño: Pantry · Lista · Recetas AI · Perfil. */
export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.textSubtle,
        tabBarStyle: {
          height: sizes.bottomNav,
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
        tabBarLabelStyle: {
          fontFamily: fonts.bodyRegular,
          fontSize: fontSizes.tab,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Alacena',
          tabBarIcon: ({ color }) => <Archive size={sizes.iconLg} color={color} />,
        }}
      />
      <Tabs.Screen
        name="lista"
        options={{
          title: 'Lista',
          tabBarIcon: ({ color }) => <ShoppingCart size={sizes.iconLg} color={color} />,
        }}
      />
      {/*
        Botón de cámara del centro de la barra. Es una pestaña más para ocupar
        su lugar en la fila, pero se dibuja con `tabBarButton` para que
        sobresalga y no muestre ícono ni etiqueta como las demás.
      */}
      <Tabs.Screen
        name="escanear"
        options={{
          title: '',
          tabBarButton: () => <CameraTabButton />,
        }}
      />
      <Tabs.Screen
        name="recetas"
        options={{
          title: 'Recetas',
          tabBarIcon: ({ color }) => <Sparkles size={sizes.iconLg} color={color} />,
        }}
      />
      <Tabs.Screen
        name="perfil"
        options={{
          title: 'Perfil',
          tabBarIcon: ({ color }) => <User size={sizes.iconLg} color={color} />,
        }}
      />
      {/*
        Alta de producto: vive dentro del grupo para que la bottom nav siga
        visible (como en el diseño), pero `href: null` la saca de la barra
        porque se entra desde el FAB, no desde una pestaña.
      */}
      <Tabs.Screen name="nuevo-producto" options={{ href: null }} />
      <Tabs.Screen name="editar-producto" options={{ href: null }} />
      <Tabs.Screen name="receta" options={{ href: null }} />
      <Tabs.Screen name="invitar-miembro" options={{ href: null }} />
      <Tabs.Screen name="invitacion" options={{ href: null }} />
      <Tabs.Screen name="historial" options={{ href: null }} />
      <Tabs.Screen name="recibo-confirmar" options={{ href: null }} />
      <Tabs.Screen name="alertas" options={{ href: null }} />
    </Tabs>
  );
}
