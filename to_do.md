# 📋 MiDespensa — Backlog / TODO

Registro vivo de decisiones y pendientes. El diseño detallado vive en los skills
(`.agents/skills/midespensa` y `midespensa-mobile`); acá va la priorización.

## Decisiones tomadas
- **Proveedor de IA: Google Gemini** (`@google/genai`), modelo `gemini-2.0-flash`.
  La key vive solo en el backend.
- **Data scopeada por `household_id`** desde el día 1 (hogar compartido sin
  migración futura).
- **Mismas convenciones que AR-restaurant-software** (monorepo, capas del backend,
  skills en `.agents/skills/`).

---

## MVP (en orden)

### Fase 0 — Setup del monorepo
- [ ] `backend/` Express + TS (ESM) corriendo con `/api/health`.
- [ ] `mobile/` Expo + TS corriendo en Expo Go.
- [ ] `docker-compose.yml` con MySQL + `db/init-01.sql`.

### Fase 1 — Auth + Hogar
- [ ] register/login/refresh con JWT; `bcryptjs`.
- [ ] Al registrarse, crear `Household` personal.
- [ ] Middleware `auth` inyecta `user` + `household`.
- [ ] **Tests** de `auth.service`.

### Fase 2 — Inventario
- [ ] CRUD categorías, productos, despensa (pantry).
- [ ] **Paginación + búsqueda** en `GET /api/products` y `/api/pantry` desde el
      inicio (`page`, `limit`, `search`, `categoryId`, `belowMin`).

### Fase 3 — Lista de compras
- [ ] Regla de **sugerencia automática** por mínimo (`origen: 'auto'`).
- [ ] Registrar `ConsumptionLog` en cada descuento.
- [ ] **Tests de `pantry.service`** (regla auto: crea/no duplica/limpia; manual
      intacto). ⬅ crítico.

### Fase 4 — Recetas con IA
- [ ] `ai.service` (Gemini) con **JSON estructurado + Zod**.
- [ ] **Manejo de errores**: retry+backoff, timeout, respuesta inválida, 429,
      mensajes claros al usuario (nunca recetas fake ante error).
- [ ] **Rate limit dedicado**: 5 sugerencias/hora por hogar.
- [ ] **Tests de `recipe.service`** con `ai.service` mockeado.

---

## Post-MVP (backlog priorizado)

1. **⭐ Escaneo de código de barras + Open Food Facts** — *killer feature*.
   Escanear → autocompletar nombre/categoría/imagen/nutrición. Baja la fricción
   de carga de ~30s a ~3s. Backend: `barcode.service` + `GET /api/products/barcode/:code`
   con cache. Mobile: `expo-camera` + pantalla `escanear`.
2. **Hogar compartido (multi-usuario)** — el modelo `Household` ya está; falta
   flujo de invitación/unión (código) + UI. Convierte la app en algo "viral"
   dentro de una familia.
3. **Historial + predicción de consumo** — desde `ConsumptionLog`: "consumís 1
   leche cada 3 días" → "te quedás sin leche el jueves" → lista predictiva
   (`origen: 'prediccion'`). `prediction.service`.
4. **Integración con supermercados** — comparar precios entre cadenas (scraping/
   APIs) o armar carrito online desde la lista. Ambicioso, muy diferenciador.
5. **Widget de pantalla de inicio** — top 3-5 productos urgentes de la lista
   (`expo-widgets` / módulo nativo).
6. **Vencimientos + notificaciones push** (`expo-notifications`) y **modo offline**
   (SQLite / WatermelonDB).

---

## Puntos de revisión ya incorporados al diseño
- ✅ Estrategia de testing (Vitest, `*.test.ts` por service).
- ✅ Manejo de errores de la IA (retry/fallback/mensajes).
- ✅ Paginación y filtros en listados.
- ✅ Endpoint + UI de búsqueda de productos.
- ✅ Rate limiting dedicado para la IA.
