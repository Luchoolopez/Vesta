import { StyleSheet, Text as RNText, type TextProps as RNTextProps } from 'react-native';
import { colors, fonts, fontSizes } from '@/theme';

export type TextVariant =
  /** Wordmark "vesta" (Philosopher 64). */
  | 'wordmark'
  /** Título de pantalla ("Tu despensa"). */
  | 'title'
  /** Subtítulo bajo el wordmark. */
  | 'subtitle'
  /** Label de formulario. */
  | 'label'
  /** Texto de input y de tarjeta. */
  | 'body'
  /** Texto secundario chico (saludo, links). */
  | 'caption'
  /** Texto de chip. */
  | 'chip'
  /** Texto de badge ("12 productos"). */
  | 'badge'
  /** Label de tab. */
  | 'tab';

export type TextProps = RNTextProps & {
  variant?: TextVariant;
  /** Sobrescribe el color del variant (usar tokens, no hex sueltos). */
  color?: string;
};

/** Texto de Vesta. Centraliza fuente, tamaño y color según el diseño. */
export function Text({ variant = 'body', color, style, ...rest }: TextProps) {
  return <RNText style={[styles[variant], color ? { color } : null, style]} {...rest} />;
}

const styles = StyleSheet.create({
  wordmark: {
    fontFamily: fonts.display,
    fontSize: fontSizes.wordmark,
    color: colors.text,
  },
  title: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.title,
    color: colors.text,
  },
  subtitle: {
    fontFamily: fonts.headingRegular,
    fontSize: fontSizes.md,
    color: colors.textMuted,
    textAlign: 'center',
  },
  label: {
    fontFamily: fonts.headingSemibold,
    fontSize: fontSizes.sm,
    color: colors.text,
  },
  body: {
    fontFamily: fonts.headingRegular,
    fontSize: fontSizes.base,
    color: colors.text,
  },
  caption: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.sm,
    color: colors.textMuted,
  },
  chip: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSizes.chip,
    color: colors.text,
  },
  badge: {
    fontFamily: fonts.bodyBold,
    fontSize: fontSizes.badge,
    color: colors.textMuted,
  },
  tab: {
    fontFamily: fonts.bodyRegular,
    fontSize: fontSizes.tab,
    color: colors.textSubtle,
  },
});
