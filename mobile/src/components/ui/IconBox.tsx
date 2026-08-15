import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import type { ReactNode } from 'react';
import { colors, radii, sizes } from '@/theme';

export type IconBoxProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** Cuadradito redondeado de 32 que enmarca el ícono de una ubicación. */
export function IconBox({ children, style }: IconBoxProps) {
  return <View style={[styles.box, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  box: {
    width: sizes.iconBox,
    height: sizes.iconBox,
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
