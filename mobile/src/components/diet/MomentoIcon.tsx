import { Coffee, Cookie, Moon, Sun } from 'lucide-react-native';
import type { Momento } from '@/api/diet.api';

const ICONOS = { desayuno: Coffee, almuerzo: Sun, merienda: Cookie, cena: Moon } as const;

/** Ícono de cada momento del día: café, sol, galletita, luna. */
export function MomentoIcon({
  momento,
  size,
  color,
}: {
  momento: Momento;
  size: number;
  color: string;
}) {
  const Icono = ICONOS[momento];
  return <Icono size={size} color={color} />;
}
