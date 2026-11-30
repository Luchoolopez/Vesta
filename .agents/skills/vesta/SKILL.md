---
name: vesta
description: App móvil para llevar el inventario de comida del hogar como una agenda, armar la lista de compras automáticamente al descontar stock, y sugerir recetas con IA (Google Gemini) usando los productos que el usuario ya tiene. Incluye escaneo de código de barras (Open Food Facts) y hogar compartido.
metadata:
  type: project
---

# Vesta

App móvil donde cada hogar anota el **stock de comida de su casa** (cuántos
paquetes de yerba, cuántas latas de tomate, etc.), como si fuera una agenda de
despensa. Sirve para que, cuando va al súper, sepa exactamente qué le falta.

Tres pilares:

1. **Inventario / despensa** — alta, edición y descuento de stock por producto.
2. **Lista de compras** — se arma sola: cuando un producto baja de su cantidad
   mínima, se sugiere agregarlo. También se agregan ítems a mano.
3. **Recetas con IA** — Gemini recibe los productos disponibles y devuelve
   recetas cocinables con esos ingredientes.

Mismo esqueleto de proyecto que **AR-restaurant-software**: monorepo con un
backend Node/Express/TS/Sequelize/MySQL y un cliente aparte. La diferencia es
que acá el cliente es una **app móvil (Expo/React Native)** — ver el skill
`vesta-mobile`.

## Objetivo del producto

- El hogar tiene su despensa cargada y actualizada en el celular.
- A medida que consume, descuenta cantidades → los productos bajo el mínimo caen
  en la lista de compras.
- En el súper, abre la lista y compra lo que falta; al volver, repone stock.
- Cuando no sabe qué cocinar, pide recetas con lo que tiene → la IA responde.

Es un producto **B2C** con foco en el **hogar** (varios usuarios comparten la
misma despensa y lista).

---

## Cómo funciona la parte de IA (recetas) — Google Gemini

La IA **no** corre en la app: es una llamada a la **API de Google Gemini desde el
backend**. Proveedor elegido: **Gemini** (SDK oficial `@google/genai`).

### Flujo
- La app pide `POST /api/recipes/suggest`.
- `recipe.service` arma el contexto con los `pantry_items` del hogar (nombres +
  cantidades + unidades) y llama a `ai.service`.
- `ai.service` es el **único** lugar que conoce `GEMINI_API_KEY`. Pide la
  respuesta en **JSON estructurado** (Gemini `responseMimeType: application/json`
  + `responseSchema`), instruyendo: *"Usá solo estos ingredientes (+ básicos como
  sal, agua, aceite). Devolveme 3 recetas: título, ingredientes, pasos."*
- Se parsea y **se valida con Zod** antes de devolver a la app; opcionalmente se
  guarda en `recipes`.

> **Regla de oro:** la API key de Gemini vive SOLO en el backend. La app nunca la
> ve ni llama a Google directo.

Modelo por defecto: **`gemini-flash-latest`** (config en `GEMINI_MODEL`). Usamos
el alias `-latest` a propósito: los ids concretos (ej. `gemini-2.0-flash`,
`gemini-2.5-flash`) **se retiran** y dan 404 con el tiempo; el alias siempre
apunta al flash estable vigente. Para listar modelos disponibles con tu key:
`ai.models.list()` del SDK `@google/genai`.

### Manejo de errores de la IA (obligatorio, no opcional)
`ai.service` debe ser defensivo. Casos y respuesta esperada:

| Situación | Qué hace el backend | Qué ve el usuario |
|-----------|--------------------|-------------------|
| **Respuesta no-JSON / inválida** (falla Zod) | 1 reintento pidiendo "solo JSON válido"; si vuelve a fallar, error controlado | "No pudimos generar recetas ahora, probá de nuevo" |
| **API caída / 5xx / timeout** | Retry con backoff exponencial (máx 2), timeout de ~20s por intento | 503 → "El asistente no está disponible, probá más tarde" |
| **Rate limit del proveedor (429)** | No reintentar en loop; respetar `Retry-After` | "Demasiadas solicitudes, esperá un momento" |
| **Sin ingredientes suficientes** | No llamar a la IA; responder temprano | "Cargá algunos productos para pedir recetas" |
| **Cualquier error** | Se loguea server-side (nunca romper con 500 crudo) | Mensaje amable, nunca el stacktrace |

- **Nunca** inventar recetas fake ante un error: se informa el fallo.
- **Fallback opcional**: devolver recetas guardadas previas (`GET /api/recipes`)
  como "mientras tanto, mirá estas".
- Toda la lógica de retry/backoff/timeout vive en `ai.service`; `recipe.service`
  solo orquesta y traduce a errores HTTP vía `app.error`.

### Rate limiting propio de la IA (proteger presupuesto)
Además del `express-rate-limit` general, la ruta `POST /api/recipes/suggest` tiene
un **limiter dedicado y agresivo**, keyed por `user_id` (o `household_id`):
**5 sugerencias/hora** por defecto (`AI_SUGGEST_RATE_LIMIT`). Al superarlo →
429 con mensaje claro. Esto evita que un usuario (o un bug) vuele el presupuesto.

---

## Testing (estrategia)

**Backend con Vitest** (rápido, ESM-friendly). Convención: un `*.test.ts` por
service, colocado en `src/services/__tests__/` (o junto al service). `npm test` en
`package.json`.

Prioridad de cobertura:

1. **`suggestion.service.test.ts`** — la **regla de qué comprar** es el core de
   negocio y hay que testearla sí o sí:
   - Stock por debajo del mínimo → se sugiere; justo en el mínimo → no.
   - Propone comprar lo que falta para el mínimo, nunca menos de 1.
   - Vence dentro de la ventana → se sugiere aunque sobre stock; más allá, o ya
     vencido, no.
   - Si vence **y** falta stock, gana `por_vencer`.
   - Lo que ya está pendiente en una lista no se vuelve a sugerir.
   Y **`pantry.service.test.ts`** para el stock: el historial (`ConsumptionLog`) se
   registra en cada descuento (por `adjust` y por `update`), y el stock nunca baja
   de 0.
2. **`recipe.service.test.ts`** — con `ai.service` **mockeado** (jamás llamar a la
   API real en tests): valida el armado de contexto, el parseo Zod y el manejo de
   una respuesta inválida.
3. **Validaciones Zod** — casos válidos/ inválidos por entidad.

Para aislar la DB en tests: mockear los modelos Sequelize o usar **SQLite en
memoria** con Sequelize. No pegarle a la MySQL real.

Mobile: testing más liviano y posterior (Jest + React Native Testing Library para
hooks/componentes críticos). No bloquea el MVP.

---

## Stack técnico

### Backend
- **Node.js + Express + TypeScript** (ESM, `"type": "module"`, `tsx watch` en dev)
- **MySQL + Sequelize** (ORM)
- **Zod** para validación de payloads y de la respuesta de la IA
- **JWT** (access + refresh) para auth; `bcryptjs` para passwords
- `helmet`, `cors`, `express-rate-limit` (general + limiter dedicado de IA)
- **`@google/genai`** para las recetas (solo backend)
- **Vitest** para tests
- API REST

### Cliente
- **App móvil Expo / React Native + TypeScript** (ver `vesta-mobile`).

### Servicios externos
- **Google Gemini** — recetas (key solo en backend).
- **Open Food Facts** (API pública) — lookup de productos por código de barras
  (nombre, categoría, imagen, info nutricional). Se consulta **desde el backend**
  (`product.service` / `barcode.service`), cacheando resultados en `products`.
- MySQL. No hace falta object storage para el MVP.

### Docker (los 3 servicios)
`docker compose up -d --build` levanta `db` (MySQL) + `backend` + `mobile`
(Metro/Expo), con el mismo patrón que AR-restaurante: un Dockerfile por servicio,
bind mount del código + volumen anónimo para `node_modules`, y red bridge común.
Los secretos del backend salen de `backend/.env` vía `env_file`.

> ⚠️ **Particularidades del servicio `mobile`** (no aplican a un front web):
> - La app corre en el **celular**, fuera de la red de Docker → no puede resolver
>   `backend`. Por eso `EXPO_PUBLIC_API_URL` y `REACT_NATIVE_PACKAGER_HOSTNAME`
>   apuntan a `HOST_LAN_IP` (la IP de la compu en la LAN).
> - **No poner `CI=true`**: en Expo desactiva el watch mode y perdés el hot
>   reload (en Vite solo evita prompts interactivos).

> **Decisión de stack:** stack base MySQL/Sequelize/Express-TS + Expo/RN. No hace
> falta otro lenguaje ni servicios pagos extra para el MVP (Gemini y Open Food
> Facts tienen tier gratuito suficiente para empezar).

---

## Estructura de carpetas

El cliente móvil se detalla en `vesta-mobile`; acá va el backend y el layout
general. **Misma arquitectura por capas que AR-restaurante:** `routes →
controllers → services → models`, con `middlewares`, `validations` (Zod) y
`config` transversales. Un archivo por entidad con sufijo por rol.

### Backend (`backend/src/`)

```
backend/
  .env
  package.json
  tsconfig.json
  vitest.config.ts
  src/
    app.ts                        # crea la app Express (middlewares, rutas)
    server.ts                     # arranca el server + conexión DB

    config/
      config.ts                   # variables de entorno tipadas
      cors.ts
      database.ts                 # Sequelize + MySQL
      rateLimit.ts                # limiter general + limiter dedicado de IA

    controllers/
      auth.controller.ts
      household.controller.ts     # hogar compartido (invitar/unirse)
      category.controller.ts
      product.controller.ts       # catálogo + búsqueda + barcode lookup
      pantry.controller.ts        # stock (pantry_items): descuento/reposición
      shopping.controller.ts      # lista de compras
      recipe.controller.ts        # recetas (dispara la IA)

    middlewares/
      auth.middleware.ts          # verifica JWT, inyecta req.user + household
      error.middleware.ts
      validateSchema.middleware.ts

    models/
      index.ts                    # registra modelos + asociaciones
      User.model.ts
      Household.model.ts
      Category.model.ts
      Product.model.ts
      PantryItem.model.ts
      ShoppingList.model.ts       # N listas por hogar
      ShoppingListItem.model.ts
      ConsumptionLog.model.ts     # historial de consumo (predicción)
      Recipe.model.ts

    routes/
      index.ts
      auth.ts
      hogar.ts                    # /api/household
      categorias.ts
      productos.ts                # incluye /search y /barcode/:code
      despensa.ts                 # /api/pantry
      lista.ts                    # /api/shopping
      recetas.ts                  # /api/recipes
      health.ts

    services/
      auth.service.ts
      household.service.ts
      category.service.ts
      product.service.ts
      barcode.service.ts          # cliente Open Food Facts + cache
      pantry.service.ts           # descuento de stock + log de consumo
      shopping.service.ts         # listas e ítems
      suggestion.service.ts       # qué comprar (calculado, sin filas propias)
      alert.service.ts            # alertas e insights (derivadas; tips fijos)
      recipe.service.ts           # arma contexto y llama a ai.service
      ai.service.ts               # cliente Gemini (ÚNICO dueño de la API key)
      prediction.service.ts       # (futuro) patrones de consumo
      __tests__/                  # *.test.ts por service

    utils/
      app.error.ts
      jwt.handle.ts
      password.handle.ts
      pagination.ts               # helper de paginación reutilizable

    validations/
      index.ts
      auth.validation.ts
      household.validation.ts
      category.validation.ts
      product.validation.ts
      pantry.validation.ts
      shopping.validation.ts
      recipe.validation.ts
```

### Layout general del repo

```
Vesta/
  backend/          # Node + Express + TS (ver arriba)
  mobile/           # Expo + React Native + TS (ver skill vesta-mobile)
  db/
    init-01.sql          # schema (CREATE TABLE)
    init-02-seed.sql     # datos de ejemplo (hogar demo, productos)
  docker-compose.yml     # db + backend + mobile (los tres servicios)
  .env                   # vars de compose (MySQL + HOST_LAN_IP)
  to_do.md               # backlog priorizado
  .agents/
    skills/
      vesta/          # este skill (producto + backend)
      vesta-mobile/   # skill app móvil + diseño
```

---

## Modelo de datos

**Todo scopeado por `household_id`** (hogar), no por usuario suelto. En el
registro se crea automáticamente un hogar personal para el usuario; así "hogar
compartido" ya funciona desde el día 1 sin migración dolorosa después.

- **Household**: id, nombre, created_at. Un hogar agrupa usuarios y toda la data.
- **User**: id, household_id, email, passwordHash, nombre, rol_hogar
  (`owner` | `member`), refresh_token, created_at.
- **Category**: id, household_id, nombre, orden. Ej: Almacén, Lácteos, Limpieza,
  Bebidas, Frescos.
- **Product**: id, household_id, category_id, nombre, unidad (paquete/lata/kg/
  litro/unidad), barcode (nullable, único por hogar), imagen_url (nullable),
  info_nutricional (JSON nullable, de Open Food Facts). Catálogo del hogar.
- **PantryItem** (stock): id, household_id, product_id, cantidad, cantidad_minima,
  fecha_vencimiento (nullable), updated_at. `cantidad_minima` = umbral que dispara
  la sugerencia de compra.
- **ShoppingList**: id, household_id, nombre, created_at. Un hogar tiene **varias**
  listas ("Compras Semanales", "Asado del Domingo"). Borrarla se lleva sus ítems.
- **ShoppingListItem**: id, household_id, **list_id**, product_id (nullable, permite
  texto libre), nombre, cantidad, comprado (bool), repuesto (bool), origen
  (`manual` | `auto` | `prediccion`), created_at.
- **ConsumptionLog**: id, household_id, product_id, cantidad (delta consumido),
  fecha. Base para el historial y la predicción de consumo.
- **Recipe**: id, household_id, titulo, ingredientes (JSON), pasos (TEXT/JSON),
  generada_por_ia (bool), created_at.

### Relaciones
- Household 1—N User, Category, Product, PantryItem, ShoppingListItem,
  ConsumptionLog, Recipe.
- Category 1—N Product.
- Product 1—1 PantryItem · 1—N ConsumptionLog · 1—N ShoppingListItem (opcional).

### Reglas de negocio centrales
1. **Sugerencias automáticas** (`suggestion.service`): se **calculan al leer**, no
   son filas. Un producto se sugiere si su stock quedó `< cantidad_minima` **o** si
   vence dentro de `DIAS_POR_VENCER` (7). Lo que ya está pendiente en alguna lista
   no se vuelve a sugerir. Para comprarlo hay que **pasarlo antes a una lista**
   (`POST /shopping/lists/:id/suggestions`); en la tarjeta de sugerencias no se
   tilda nada.

   > **Por qué calculado y no materializado:** vencer pasa **con el tiempo**, no
   > cuando alguien toca la despensa. Con la sugerencia como fila creada por un
   > hook de escritura, un producto que vence mañana no aparecía hasta que alguien
   > editara su stock. Calculando al leer no hace falta cron y nunca queda vieja.
   > La comparación de stock es estricta (`<`): estar justo en el mínimo ya está
   > bien, y con `<=` un producto parado en su mínimo quedaba sugerido para siempre.
2. **Historial**: cada descuento registra un `ConsumptionLog`.
3. **Predicción (futuro)**: `prediction.service` analiza los logs para estimar
   "te quedás sin X el día Y" y pre-sugerir con `origen: 'prediccion'`.

---

## Endpoints (REST, bajo `/api`, JWT salvo auth)

```
POST   /api/auth/register              (crea usuario + hogar + 6 ubicaciones)
POST   /api/auth/login
POST   /api/auth/refresh
GET    /api/auth/me                    usuario autenticado (restaurar sesión)
PATCH  /api/auth/me                    editar nombre/apellido/email/teléfono

GET    /api/household                  datos del hogar + miembros
GET    /api/household/invitations      invitaciones pendientes del hogar
POST   /api/household/invitations      invitar por email → devuelve código
DELETE /api/household/invitations/:id  cancelar una invitación pendiente
POST   /api/household/invitations/accept  unirse con el código

POST   /api/receipts/scan              lee fotos del ticket con Gemini (limiter IA)
POST   /api/receipts/confirm           impacta el recibo revisado en la despensa

GET    /api/categories                 CRUD categorías
POST   /api/categories

GET    /api/products?search=&categoryId=&page=&limit=   catálogo (paginado + búsqueda)
POST   /api/products
GET    /api/products/barcode/:code     lookup Open Food Facts (proxy + cache)

GET    /api/pantry?search=&categoryId=&belowMin=&page=&limit=   stock (paginado + filtros)
POST   /api/pantry                     agregar producto al stock
PATCH  /api/pantry/:id                 ajustar cantidad (descuento/reposición)
POST   /api/pantry/bulk                alta rápida de varios productos (ubicación por tipo)

GET    /api/shopping/lists                  listas del hogar, con sus ítems
POST   /api/shopping/lists                  crear lista
PATCH  /api/shopping/lists/:id              renombrar
DELETE /api/shopping/lists/:id              borrar lista (y sus ítems)
DELETE /api/shopping/lists/:id/purchased    vaciar los comprados de esa lista
POST   /api/shopping/lists/:id/items        agregar ítem manual a la lista
POST   /api/shopping/lists/:id/suggestions  pasar una sugerencia a la lista
GET    /api/shopping/suggestions            calculadas: por vencer o bajo mínimo
PATCH  /api/shopping/items/:id              marcar comprado / editar
POST   /api/shopping/items/:id/purchase     comprar (y opcionalmente reponer stock)
DELETE /api/shopping/items/:id

POST   /api/recipes/suggest            recetas con IA (limiter dedicado: 5/h)
GET    /api/recipes                    recetas guardadas

GET    /api/alerts                     alertas derivadas + tip del día

GET    /api/diet/profile               perfil nutricional (null si no hizo el cuestionario)
PUT    /api/diet/profile               crear/editar perfil → recalcula calorías
GET    /api/diet/plan                  plan semanal + faltantes por comida (null si no hay)
POST   /api/diet/plan/generate         arma la semana con IA (limiter: 3/h por persona)
GET    /api/diet/plan/shopping         qué falta comprar (semana sumada vs despensa)
POST   /api/diet/plan/shopping         pasa faltantes elegidos a una lista
GET    /api/diet/meals/:id             detalle de una comida
PATCH  /api/diet/meals/:id             seguimiento: { completada }
POST   /api/diet/meals/:id/steps       receta paso a paso con IA (solo la 1ª vez; 40/h)
```

### Modelos de IA (medido el 29/11/2026)

- `GEMINI_FAST_MODEL` (default `gemini-3.5-flash-lite`): plan de dieta, pasos de
  comidas y recetas. `GEMINI_MODEL` (default `gemini-3.6-flash`; 3.5-flash quedó
  deprecado): lectura de recibos. `GEMINI_FALLBACK_MODEL` ante 503/429.
- **Gemini 3 no acepta `thinkingBudget: 0`**: flash lo ignoraba (pensaba ~5.000
  tokens, 67 s) y flash-lite respondía 400. Se usa `thinkingLevel`
  (`GEMINI_THINKING_LEVEL`, default MINIMAL); si un modelo lo rechaza, se reintenta
  sin fijarlo.
- Todas las llamadas mandan `responseJsonSchema` (`validations/ai.schemas.ts`):
  la respuesta llega con la forma pedida; Zod sigue validando rangos.
- El plan valida que cada día quede a ±12% de las calorías objetivo o reintenta.
- Plan gratuito de Gemini: ~20 pedidos por día **por modelo**. Un plan son 2
  pedidos y cada comida abierta por primera vez, 1.

### Dieta / plan semanal

- **Por usuario, no por hogar** (`nutrition_profiles`, `meal_plans`,
  `meal_plan_meals`): la despensa se comparte, la dieta no. El stock se cruza
  con el hogar en el que esté la persona al leer.
- **Calorías las calcula el backend** (`utils/nutricion.ts`, Mifflin-St Jeor ×
  actividad, −20% tope 600 para bajar, +12% tope 450 para subir, piso 1200/1500).
  A menores de 18 o con IMC < 18.5 no se les arma déficit. La IA recibe el número.
- **Generación en dos tandas en paralelo** (lun-jue y vie-dom), timeout 35 s por
  tanda: medido, una tanda tarda 9-21 s y a veces Gemini cuelga un pedido; en una
  sola llamada con 4 comidas/día tardaba ~2 min. Se valida que estén todas las
  comidas (día × momento) o se reintenta. El plan anterior se borra recién cuando
  el nuevo llegó bien.
- **Pasos bajo demanda**: el plan trae ingredientes con cantidad pero no pasos;
  se piden al abrir cada comida y se guardan.
- **Semana**: lunes a viernes arma la semana en curso; sábado y domingo, la que
  viene. Se guarda solo el último plan.
- **Porciones** (`nutrition_profiles.porciones`, 1-10): para cuántas personas se
  cocina. La IA genera cada comida para 1 porción (las calorías son las de la
  persona) y las cantidades se multiplican **al leer** (`escalar`): detalle,
  compras y descuento de stock. Cambiar las porciones no requiere rearmar el plan;
  los pasos se vuelven a pedir si `pasos_porciones` no coincide.
- **Seguimiento del peso** (`weight_logs`, uno por persona y día; `weight.service`):
  el peso del perfil es siempre el del último registro y con él se recalculan las
  calorías objetivo (aplican al próximo plan). El cuestionario anota el peso
  inicial. El ritmo semanal es la pendiente de una regresión sobre las últimas 4
  semanas (necesita ≥ 7 días de datos); avisa si se baja > 1 kg/semana.
  `GET/POST /api/diet/weight`, `DELETE /api/diet/weight/:id`.
- **Cambiar una comida** (`POST /api/diet/meals/:id/swap`, `preferencia`:
  distinta | rapida | despensa; limiter 15/h por persona): la IA propone UNA comida
  para el mismo día y momento, con las mismas calorías (±15% o se reintenta) y sin
  repetir los otros platos de la semana. Se reemplaza en el lugar (mismo id) y sin
  pasos. No se permite si la comida ya está marcada como hecha.
- **Marcar una comida como hecha descuenta de la Alacena** (`diet.service.updateMeal`):
  busca cada ingrediente en la despensa (`buscarEnDespensa`) y descuenta solo si
  la unidad se puede convertir con certeza (g↔kg, ml↔litro, unidad↔docena).
  Gramos contra "paquete"/"unidad" no se adivinan: vuelven en `revisar` para que
  la persona lo ajuste. Nunca deja stock negativo, crea `ConsumptionLog` y anota el
  historial. Lo descontado se guarda en `meal_plan_meals.descontado`; destildar lo
  devuelve exacto y borra esos consumos. Marcar dos veces no descuenta dos veces.
- **Compras**: suma cantidades de la semana por ingrediente (singular/plural
  unificado en `utils/ingredientes.ts`), descarta despensa y básicos (sal, agua,
  pimienta) y marca lo que ya está pendiente en alguna lista.

### Paginación y filtros (convención)
`GET /api/pantry` y `GET /api/products` **siempre** paginan (un hogar puede tener
200+ productos). Query params: `page` (1-based), `limit` (default 20, máx 100),
`search` (match por nombre, case-insensitive), `categoryId`, y en pantry
`belowMin=true` (solo bajo el mínimo). Respuesta:
`{ data: [...], page, limit, total, totalPages }`. Helper en `utils/pagination.ts`.

---

## Roadmap

### MVP
1. **Fase 0** — Monorepo: backend Express vacío + app Expo vacía corriendo, MySQL
   por docker-compose.
2. **Fase 1** — Auth JWT (register/login/refresh) + creación de hogar; middleware
   `auth`. Tests de auth.
3. **Fase 2** — CRUD categorías + productos + despensa (stock), con **paginación y
   búsqueda** desde el inicio.
4. **Fase 3** — Lista de compras + regla de sugerencia automática por mínimo +
   `ConsumptionLog`. **Tests de `pantry.service`.**
5. **Fase 4** — Recetas con IA (`ai.service` Gemini + `recipe.service`) con manejo
   de errores y **rate limit dedicado**.

### Post-MVP (backlog — ver `to_do.md`)
6. **Escaneo de código de barras + Open Food Facts** — *killer feature*: escanear →
   autocompletar nombre/categoría/imagen/nutrición. Baja la fricción de carga de
   ~30s a ~3s. (`expo-camera` + `barcode.service`).
7. **Hogar compartido (multi-usuario)** — el modelo ya está listo (`Household`);
   falta el flujo de invitación/unión y la UI.
8. **Historial y predicción de consumo** — patrones desde `ConsumptionLog`:
   "te vas a quedar sin leche el jueves" + lista predictiva.
9. **Integración con supermercados** — comparar precios entre cadenas / armar
   carrito online desde la lista (ambicioso, muy diferenciador).
10. **Widget de pantalla de inicio** — top 3-5 productos urgentes de la lista
    (`expo-widgets` o módulo nativo).
11. **Vencimientos + notificaciones push** (`expo-notifications`), modo offline.

---

## Riesgos / cosas a tener en cuenta

- **Fricción de carga inicial** es la barrera #1. El **escaneo de barras** (Fase 6)
  es la mejor mitigación; mientras tanto: buscador, categorías rápidas, `+1/−1`.
- **Unidades heterogéneas**: mantener `unidad` por producto y no mezclar en la
  lógica de mínimos.
- **La IA puede alucinar**: SIEMPRE JSON estructurado validado con Zod; instruir a
  Gemini a usar solo los ingredientes provistos (+ básicos).
- **Presupuesto de IA**: rate limit dedicado (5/h) + guardar recetas + generación
  disparada explícitamente por el usuario.
- **Escala de listados**: paginar `pantry`/`products` desde el inicio.
- **Open Food Facts**: no siempre tiene el producto (sobre todo marcas locales
  argentinas). Fallback a carga manual, siempre.
- **Probar en celular real**: la app corre en Expo Go y apunta a la **IP LAN** del
  backend, no a `localhost` (`EXPO_PUBLIC_API_URL`).

---

## Referencias

- Expo: https://docs.expo.dev
- Sequelize: https://sequelize.org
- Google Gemini API + SDK `@google/genai`: https://ai.google.dev
- Open Food Facts (API de productos por barcode): https://world.openfoodfacts.org/data
- Vitest: https://vitest.dev
