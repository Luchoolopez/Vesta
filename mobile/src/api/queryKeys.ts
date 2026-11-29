/** Keys centralizadas de React Query, para invalidar sin adivinar strings. */
export const queryKeys = {
  household: ['household'] as const,
  invitations: ['household', 'invitations'] as const,
  /** Las que me llegaron a mí, no las que mandé. */
  myInvitations: ['household', 'invitations', 'mine'] as const,
  locations: ['locations'] as const,
  products: (filters?: Record<string, unknown>) => ['products', filters ?? {}] as const,
  pantry: (filters?: Record<string, unknown>) => ['pantry', filters ?? {}] as const,
  shopping: ['shopping'] as const,
  shoppingLists: ['shopping', 'lists'] as const,
  suggestions: ['shopping', 'suggestions'] as const,
  recipes: ['recipes'] as const,
  alerts: ['alerts'] as const,
  /** Dieta: perfil nutricional, plan semanal, compras del plan y cada comida. */
  dietProfile: ['diet', 'profile'] as const,
  dietPlan: ['diet', 'plan'] as const,
  dietShopping: ['diet', 'plan', 'shopping'] as const,
  dietMeal: (id: number | null) => ['diet', 'meal', id] as const,
  dietWeight: ['diet', 'weight'] as const,
  /** Borrador del recibo leído por la IA, entre escanear y confirmar. */
  receiptDraft: ['receipt', 'draft'] as const,
};
