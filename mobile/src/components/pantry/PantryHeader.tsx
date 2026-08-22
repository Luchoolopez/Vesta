import { Pressable, StyleSheet, View } from 'react-native';
import { Bell } from 'lucide-react-native';
import { Text } from '@/components/ui';
import { colors, fonts, fontSizes, radii, sizes, spacing } from '@/theme';

export type PantryHeaderProps = {
  /** Nombre del hogar ("Casa de Sofía"). */
  householdName?: string;
  /** Cuántas alertas hay; pinta el punto sobre la campana. */
  alertCount?: number;
  onAlerts?: () => void;
};

/**
 * Encabezado de la despensa: saludo + campana de alertas.
 *
 * No lleva avatar: al perfil se entra por su pestaña en la barra de abajo, y
 * tener dos accesos a lo mismo solo agrega ruido.
 */
export function PantryHeader({ householdName, alertCount = 0, onAlerts }: PantryHeaderProps) {
  return (
    <View style={styles.header}>
      <View style={styles.greeting}>
        <Text variant="caption">{householdName ? `Hola, ${householdName}` : 'Hola'}</Text>
        <Text variant="title">Tu despensa</Text>
      </View>

      {onAlerts ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            alertCount > 0 ? `Alertas, ${alertCount} sin ver` : 'Alertas e insights'
          }
          onPress={onAlerts}
          hitSlop={spacing.md}
          style={({ pressed }) => [styles.bell, pressed && styles.pressed]}
        >
          <Bell size={sizes.iconLg} color={colors.text} />
          {alertCount > 0 ? (
            <View style={styles.dot}>
              <Text style={styles.dotText}>{alertCount > 9 ? '9+' : alertCount}</Text>
            </View>
          ) : null}
        </Pressable>
      ) : null}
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
  bell: {
    width: sizes.avatar,
    height: sizes.avatar,
    borderRadius: sizes.avatar / 2,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  dot: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    paddingHorizontal: spacing.xs,
    borderRadius: radii.pill,
    backgroundColor: colors.accent,
    borderWidth: 2,
    borderColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotText: {
    fontFamily: fonts.bodyBold,
    fontSize: fontSizes.tab,
    color: colors.textOnBrand,
  },
});
