export interface Paginated<T> {
  data: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

/** Normaliza page/limit con defaults y topes. */
export function parsePagination(input: { page?: number; limit?: number }): {
  page: number;
  limit: number;
  offset: number;
} {
  let page = Number(input.page) || 1;
  let limit = Number(input.limit) || DEFAULT_LIMIT;
  if (page < 1) page = 1;
  if (limit < 1) limit = DEFAULT_LIMIT;
  if (limit > MAX_LIMIT) limit = MAX_LIMIT;
  return { page, limit, offset: (page - 1) * limit };
}

/** Arma la respuesta paginada estándar. */
export function buildPage<T>(rows: T[], total: number, page: number, limit: number): Paginated<T> {
  return { data: rows, page, limit, total, totalPages: Math.ceil(total / limit) };
}
