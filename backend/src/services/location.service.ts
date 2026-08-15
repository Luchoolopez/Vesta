import { literal } from 'sequelize';
import { Location } from '../models/index.js';
import { AppError } from '../utils/app.error.js';
import type {
  CreateLocationInput,
  UpdateLocationInput,
} from '../validations/location.validation.js';

/**
 * Lista las ubicaciones con la cantidad de productos de cada una
 * (el diseño muestra "12 productos" en cada tarjeta).
 */
export function list(householdId: number) {
  return Location.findAll({
    where: { householdId },
    attributes: {
      include: [
        [
          literal('(SELECT COUNT(*) FROM products AS p WHERE p.location_id = Location.id)'),
          'productCount',
        ],
      ],
    },
    order: [
      ['orden', 'ASC'],
      ['nombre', 'ASC'],
    ],
  });
}

export function create(householdId: number, input: CreateLocationInput) {
  return Location.create({
    householdId,
    nombre: input.nombre,
    icono: input.icono ?? 'other',
    orden: input.orden ?? 0,
  });
}

async function findOwned(householdId: number, id: number): Promise<Location> {
  const location = await Location.findOne({ where: { id, householdId } });
  if (!location) throw AppError.notFound('Ubicación no encontrada');
  return location;
}

export async function update(householdId: number, id: number, input: UpdateLocationInput) {
  const location = await findOwned(householdId, id);
  return location.update(input);
}

export async function remove(householdId: number, id: number): Promise<void> {
  const location = await findOwned(householdId, id);
  await location.destroy();
}
