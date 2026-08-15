import {
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { Search } from 'lucide-react-native';
import { colors, fonts, fontSizes, radii, sizes, spacing } from '@/theme';

export type SearchBarProps = Omit<TextInputProps, 'style'> & {
  containerStyle?: StyleProp<ViewStyle>;
};

/** Buscador de Vesta: alto 44, radio 14, borde neutro y lupa a la izquierda. */
export function SearchBar({
  placeholder = 'Buscar caja o producto',
  containerStyle,
  ...rest
}: SearchBarProps) {
  return (
    <View style={[styles.box, containerStyle]}>
      <Search size={sizes.iconMd} color={colors.textSubtle} />
      <TextInput
        style={styles.input}
        placeholder={placeholder}
        placeholderTextColor={colors.textSubtle}
        returnKeyType="search"
        {...rest}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    height: sizes.searchBar,
    width: '100%',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.input,
    paddingHorizontal: spacing['2xl'],
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  input: {
    flex: 1,
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.sm,
    color: colors.text,
    paddingVertical: 0,
  },
});
