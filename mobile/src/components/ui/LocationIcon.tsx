import { Box, CircleX, Leaf, Refrigerator, ShelvingUnit, Snowflake } from 'lucide-react-native';
import { colors, sizes } from '@/theme';

/**
 * Íconos de ubicación. Las claves son las mismas que devuelve el backend en
 * `location.icono` (ver ICONOS_UBICACION en el modelo Location).
 * Los glifos son exactamente los que usa el diseño en Figma (set Lucide).
 */
const ICONS = {
  fridge: Refrigerator,
  pantry: ShelvingUnit,
  freezer: Snowflake,
  produce: Leaf,
  spices: CircleX,
  other: Box,
} as const;

export type LocationIconName = keyof typeof ICONS;

export type LocationIconProps = {
  name?: string;
  size?: number;
  color?: string;
};

/** Renderiza el ícono de una ubicación; cae en `other` si el slug no existe. */
export function LocationIcon({
  name,
  size = sizes.iconMd,
  color = colors.text,
}: LocationIconProps) {
  const Icon = ICONS[(name ?? 'other') as LocationIconName] ?? ICONS.other;
  return <Icon size={size} color={color} />;
}
