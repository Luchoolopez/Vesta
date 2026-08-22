/**
 * Design tokens de Vesta.
 *
 * Valores extraídos del archivo de Figma (K7eRdKLidqWUAr8hiUvmlC) — son la
 * fuente de verdad del diseño. Si algo cambia en Figma, se actualiza acá y
 * se propaga a toda la app: ningún componente debe hardcodear colores,
 * tamaños ni tipografías.
 */

export const colors = {
  /** Fondo general de la pantalla. */
  bg: '#f9fafb',
  /** Superficie de tarjetas, inputs, nav. */
  surface: '#ffffff',
  /** Fondo suave: cajita de ícono, badge, ilustración. */
  surfaceMuted: '#f9fafb',

  /** Verde salvia de marca: botones, FAB, tab activo, links. */
  brand: '#556e5d',
  /** Verde muy claro: fondo de ilustraciones decorativas. */
  brandSoft: '#edf2ee',
  /** Verde apenas más oscuro que brandSoft: estante de la ilustración. */
  brandSofter: '#e1ebe4',
  /** Verde grisáceo claro: bordes de campos de formulario. */
  brandBorder: '#d1ddd6',
  /** Terracota de acento (ilustraciones, alertas suaves). */
  accent: '#e37d64',
  /** Fondo suave del acento: banners y pills de la sección de IA. */
  accentSoft: '#fdf1ee',
  /** Rojo de acciones destructivas (borrar). */
  danger: '#dc2626',
  /** Fondo suave del ícono de peligro. */
  dangerSoft: '#fef2f2',
  /** Ámbar de advertencia: alertas de vencimiento. */
  warning: '#f59e0b',
  /** Fondo suave del ícono de advertencia. */
  warningSoft: '#fef3c7',

  /** Texto principal. */
  text: '#111827',
  /** Texto secundario (subtítulos, badges, tabs inactivos). */
  textMuted: '#4b5563',
  /** Texto de apoyo, entre el secundario y el placeholder (subtítulos de sección). */
  textSoft: '#6b7280',
  /** Placeholders e iconografía inactiva. */
  textSubtle: '#9ca3af',
  /** Texto sobre fondo de marca. */
  textOnBrand: '#ffffff',

  /** Borde neutro: tarjetas, chips, nav. */
  border: '#e9ecef',
  /** Fondo del avatar cuando no hay imagen. */
  avatarBg: '#e2e8f0',
} as const;

/**
 * Familias tipográficas. En React Native NO se usa fontWeight con fuentes
 * custom: hay que nombrar el archivo exacto. Estos nombres los expone
 * @expo-google-fonts y se cargan en app/_layout.tsx.
 */
export const fonts = {
  /** Wordmark "vesta". */
  /** Fuente del logo (`logo-vesta` en Figma). */
  display: 'AbrilFatface_400Regular',
  /** Títulos, formularios y botones. */
  headingRegular: 'Outfit_400Regular',
  headingSemibold: 'Outfit_600SemiBold',
  headingBold: 'Outfit_700Bold',
  /** Texto de interfaz (listas, chips, tabs). */
  bodyRegular: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemibold: 'Inter_600SemiBold',
  bodyBold: 'Inter_700Bold',
} as const;

/** Escala tipográfica del diseño. */
export const fontSizes = {
  tab: 11,
  badge: 12,
  chip: 13,
  sm: 14,
  base: 15,
  md: 16,
  /** Títulos de pantallas de detalle y de hojas inferiores. */
  lg: 18,
  /** Título de hojas de confirmación. */
  xl: 20,
  title: 24,
  /** Título del onboarding. */
  hero: 28,
  /** Wordmark en login/registro. */
  wordmark: 64,
  /** Wordmark en el onboarding (más grande). */
  wordmarkLg: 96,
} as const;

/** Escala de espaciado (múltiplos de 2/4 usados en el diseño). */
export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 6,
  md: 8,
  lg: 10,
  xl: 12,
  '2xl': 14,
  '3xl': 16,
  '4xl': 20,
  /** Padding horizontal estándar de pantalla. */
  screen: 24,
  '5xl': 32,
} as const;

/** Radios de borde. */
export const radii = {
  xs: 4,
  sm: 6,
  md: 8,
  lg: 10,
  xl: 12,
  input: 14,
  card: 14,
  button: 16,
  illustration: 20,
  /** Ilustración grande del onboarding. */
  illustrationLg: 24,
  fab: 28,
  screen: 32,
  /** Píldora (chips y badges). */
  pill: 999,
} as const;

/** Alturas fijas que define el diseño. */
export const sizes = {
  /** Botón cuadrado del encabezado (back). */
  headerButton: 32,
  searchBar: 44,
  input: 52,
  button: 56,
  bottomNav: 72,
  avatar: 40,
  fab: 56,
  iconBox: 32,
  iconSm: 16,
  iconMd: 18,
  iconLg: 20,
  iconXl: 24,
} as const;

/**
 * Sombras, con los valores exactos del diseño.
 *
 * Se usa `boxShadow` (RN 0.76+, sintaxis tipo CSS) en vez de las props
 * `shadow*`, que quedaron deprecadas en React Native 0.81 y tiran warning.
 * Con la New Architecture activada (`newArchEnabled` en app.json) funciona
 * tanto en iOS como en Android, así que tampoco hace falta `elevation`.
 */
export const shadows = {
  /** FAB. */
  fab: {
    boxShadow: '0px 8px 8px rgba(85, 110, 93, 0.25)',
  },
  /** Botón primario. */
  button: {
    boxShadow: '0px 8px 8px rgba(85, 110, 93, 0.13)',
  },
  /** Tarjeta elevada (formularios). */
  card: {
    boxShadow: '0px 4px 6px rgba(17, 24, 39, 0.04)',
  },
  /** Botón de la sección de IA (naranja). */
  accentButton: {
    boxShadow: '0px 8px 8px rgba(227, 125, 100, 0.19)',
  },
} as const;

export const theme = { colors, fonts, fontSizes, spacing, radii, sizes, shadows } as const;
export type Theme = typeof theme;
