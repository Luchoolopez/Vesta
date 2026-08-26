# 📋 Vesta — Backlog / TODO

Registro vivo de decisiones y pendientes. El diseño detallado vive en los skills
(`.agents/skills/vesta` y `vesta-mobile`); acá va la priorización.

## Decisiones tomadas
- **Expo SDK 54** (no el último). Motivo: Expo dejó de actualizar **Expo Go en el
  App Store**; la versión de la tienda soporta **SDK 54**, y 55/56/57 no están
  disponibles. En iPhone, usar SDK 57 obligaba a `eas go`/development build, que
  requieren **Apple Developer Program (USD 99/año)**. Con SDK 54 se prueba gratis
  en iPhone con el Expo Go de la tienda.
  - Al publicar en el App Store habrá que pagar los USD 99 igual; ahí conviene
    pasar a **development build** y, de paso, subir de SDK.
  - En Android esta restricción no existe.
  - Ref: https://expo.dev/changelog/expo-go-and-app-store-may-2026
- **Proveedor de IA: Google Gemini** (`@google/genai`), modelo `gemini-flash-latest`.
  La key vive solo en el backend.
- **Data scopeada por `household_id`** desde el día 1 (hogar compartido sin
  migración futura).
- **Mismas convenciones que AR-restaurant-software** (monorepo, capas del backend,
  skills en `.agents/skills/`).

---

## MVP (en orden)

### Fase 0 — Setup del monorepo ✅
- [x] `backend/` Express + TS (ESM) corriendo con `/api/health`.
- [x] `mobile/` Expo + TS (Expo Router) scaffolding listo.
- [x] `docker-compose.yml` con MySQL (`vesta-mysql`) + `db/init-01.sql`.

### Fase 1 — Auth + Hogar ✅
- [x] register/login/refresh con JWT (access 15m / refresh 30d); `bcryptjs`.
- [x] Al registrarse, crea `Household` personal (rol `owner`) en transacción.
- [x] Middleware `auth` inyecta `req.auth` (userId + householdId).
- [x] `GET /api/household` con miembros (sin datos sensibles).
- [x] Modelos Sequelize `Household` + `User` con `sync({ alter })` en dev.
- [~] Tests: unitarios de `jwt.handle` y `password.handle` (5 casos ✅).
      Falta test de integración de `auth.service` (con SQLite en memoria) — se
      arma junto con `pantry.service` en Fase 3.
- Verificado end-to-end: smoke test de 19 casos contra MySQL real, 19/19 OK.

**Limitación conocida (aceptable para MVP):** un solo `refresh_token` por usuario.
Cada login/refresh rota el token → invalida sesiones anteriores en otros
dispositivos. Si más adelante se quiere multi-dispositivo, pasar a una tabla
`sessions` (N tokens por usuario).

### Fase 2 — Inventario ✅
- [x] CRUD categorías, productos, despensa (pantry), todo scopeado por hogar.
- [x] **Paginación + búsqueda** en `GET /api/products` y `/api/pantry`
      (`page`, `limit`, `search`, `categoryId`, `belowMin`). Respuesta
      `{ data, page, limit, total, totalPages }`.
- [x] `POST /api/pantry/:id/adjust` (`delta`) para `+1/−1` — floor en 0.
- [x] Índices únicos: `(household_id, barcode)` en products, `(household_id,
      product_id)` en pantry_items.
- Verificado: smoke test de 29 casos (incluye **aislamiento entre hogares**), 29/29 OK.

### Fase 3 — Lista de compras ✅
- [x] CRUD lista de compras (`/api/shopping`): alta manual o desde producto,
      marcar comprado, borrar. Pendientes primero.
- [x] Regla de **sugerencia automática** por mínimo (`origen: 'auto'`), enganchada
      en `pantry.add/update/adjust`, todo en transacción.
- [x] Registrar `ConsumptionLog` en cada descuento real (delta negativo).
- [x] **Tests de `pantry.service`** con SQLite en memoria: 7 casos (crea / no
      duplica / limpia al reponer / no toca manual / registra consumo / floor 0). ⬅ crítico.
- Verificado: unit tests 12/12 + smoke test Fase 3 13/13 OK.
- Infra de test: `NODE_ENV=test` → SQLite en memoria (no toca MySQL real).

### Fase 4 — Recetas con IA ✅
- [x] `ai.service` (Gemini, SDK `@google/genai`) con **JSON + Zod**, `thinkingBudget: 0`.
- [x] **Manejo de errores**: timeout 30s, retry+backoff (máx 2), respuesta inválida,
      503 sin key, mensajes amables (nunca recetas fake ante error).
- [x] **Rate limit dedicado**: 5 sugerencias/hora por hogar (`config/rateLimit.ts`).
- [x] **Tests de `recipe.service`** con `ai.service` mockeado (no pega a Gemini real).
- Verificado end-to-end contra Gemini real: 11/11. Latencia ~8s (thinking off).

**⚠️ Lección de modelo:** `gemini-2.0-flash` fue **retirado** (404). Usamos el alias
**`gemini-flash-latest`** para no volver a romper cuando retiren una versión. Para
listar modelos vigentes: `ai.models.list()`.

### Frontend — Design system ✅
- [x] Conectado a Figma (archivo `K7eRdKLidqWUAr8hiUvmlC`, 10 pantallas diseñadas).
- [x] `src/theme/tokens.ts` con los valores **reales** de Figma (colores, 3 familias
      tipográficas, radios, spacing, alturas, sombras).
- [x] Fuentes cargadas: Philosopher (wordmark), Outfit (títulos/forms), Inter (UI).
- [x] 11 componentes base en `src/components/ui/` (Text, Button, Input, SearchBar,
      Card, Chip, Badge, IconBox, Fab, LocationIcon, Screen).
- [x] Íconos con `lucide-react-native` (mismo set que el diseño, mapeo 1:1).
- Verificado en navegador: tokens computados coinciden con Figma (brand #556e5d,
      botón h56/r16, input h52/r14 borde #d1ddd6, badge Inter_700Bold 12px) y
      geometría de íconos 16/18/20/24. Typecheck limpio.
- Muestrario temporal en `src/app/(tabs)/index.tsx` (se reemplaza al construir pantallas).
- [x] **Migrado de SDK 57 → SDK 54** para poder probar en iPhone con el Expo Go
      del App Store (ver "Decisiones tomadas"). El design system se conservó
      intacto: mismos tokens, mismos 11 componentes, verificado de nuevo en
      navegador. `expo-doctor` 18/18. Estructura `src/` con alias `@/*` → `./src/*`
      (`assets/` queda en la raíz porque lo referencia `app.json`).

### Frontend — Auth ✅
- [x] Cliente API (`src/api/client.ts`): JWT automático, **refresh transparente**
      ante 401 (con deduplicación de refresh concurrentes) y logout si el refresh
      falla. Tokens en `expo-secure-store` (localStorage solo en la vista web).
- [x] `AuthContext` (signIn/signUp/signOut) + restauración de sesión al abrir.
- [x] `GET /api/auth/me` **agregado al backend** — faltaba: la app no tenía cómo
      saber quién era el usuario logueado al restaurar la sesión.
- [x] Pantallas **onboarding · login · register** fieles al diseño, con
      `PantryIllustration` (frascos dibujados con Views), `AuthHeader` y `Checkbox`.
- [x] Redirect por sesión en `src/app/index.tsx`; grupo de rutas `(auth)`.
- Verificado end-to-end en navegador contra MySQL real: registro → crea usuario
  `owner` + hogar + 6 ubicaciones → logout → login → **sesión persiste al
  recargar**. Sin errores de consola. Backend: 8/8 checks de `/auth/me` y
  manejo de credenciales inválidas. Unit tests 15/15. Typecheck limpio.

### Infra — Docker completo ✅
- [x] `docker compose up -d --build` levanta **db + backend + mobile**, con el
      mismo patrón que AR-restaurante (Dockerfile por servicio, bind mount del
      código + volumen anónimo para `node_modules`, red bridge compartida).
- [x] Secretos del backend vía `env_file: ./backend/.env` (no se duplican en el
      repo); compose solo pisa `DB_HOST=db` y demás config de red.
- [x] `HOST_LAN_IP` en el `.env` de la raíz.
- Verificado: 5/5 checks contra el stack dockerizado (API, `db:up`, registro,
  `/auth/me`, ubicaciones por defecto) + la app renderiza desde el Metro del
  contenedor y el manifest anuncia `192.168.1.100:8081`.

**Dos diferencias con AR-restaurante (por ser app móvil, no web):**
1. La app corre en el **celular**, fuera de la red de Docker → no puede usar
   `backend:3000`. Por eso `EXPO_PUBLIC_API_URL` y
   `REACT_NATIVE_PACKAGER_HOSTNAME` usan `HOST_LAN_IP`. (En AR-restaurante el
   front corre en el navegador del host y Vite proxea a `backend:3000`.)
2. **`CI=true` NO va en el servicio mobile**: en Expo desactiva el watch mode y
   perdés el hot reload (en Vite solo evita prompts interactivos).

- [x] Sombras migradas de `shadow*` (deprecadas en RN 0.81) a `boxShadow`.
- [x] **Teclado suave + campo enfocado visible** (`FormScreen`): reemplaza a
      `KeyboardAvoidingView` (que cambiaba el padding y hacía saltar el layout)
      por `automaticallyAdjustKeyboardInsets` (curva nativa, sin reflow) **más**
      auto-scroll al input enfocado vía el contexto `keyboard-scroll`.
      Las dos piezas son necesarias: solo con insets el teclado tapaba los
      campos. Sin dependencias nuevas: se descartó
      `react-native-keyboard-controller` porque no viene en Expo Go.

### Frontend — pantry-home ✅
- [x] **Despensa** (`(tabs)/index.tsx`): saludo con nombre del hogar + avatar,
      buscador, chips de ubicación y grid 2×N con contador de productos.
- [x] Estado filtrado (búsqueda o ubicación elegida) → lista de productos con
      `QuantityStepper` −/+ que descuenta/repone stock contra el backend.
- [x] **Bottom nav de 4 tabs** del diseño: Pantry · Lista · Recetas AI · Perfil.
- [x] **Perfil** funcional (cuenta, hogar con miembros, cerrar sesión).
      `Lista` y `Recetas AI` quedan como placeholders honestos.
- [x] Backend: los listados de despensa/productos ahora incluyen el `icono` de la
      ubicación (faltaba para pintar el ícono en cada fila).
- Verificado end-to-end en el stack dockerizado: sesión restaurada sola, grid con
  "3 productos", filtro por chip, y el `−` disparando la **regla de sugerencia
  automática** (Leche pasó a 2 → se marcó "Reponer" y apareció en la lista de
  compras con `origen: auto`).

**⚠️ Lección de ruteo (Expo Router):** los grupos entre paréntesis NO agregan
segmento, así que `app/index.tsx` y `app/(tabs)/index.tsx` colisionan (los dos
son `"/"`) y la pantalla queda a medio montar **sin tirar error**. El gate de
sesión va en `app/_layout.tsx` con `useSegments()` + `router.replace`, y el
onboarding tiene su propia ruta `/onboarding`. Las screens condicionales
(`{user ? <Stack.Screen/> : ...}`) **no** disparan la navegación por sí solas.

**⚠️ Operativa con Docker en Windows:** tras renombrar o mover archivos de ruta,
reiniciar el contenedor (`docker compose restart mobile`): el file watcher no ve
esos cambios sobre el bind mount y quedan la caché de Metro y los tipos de ruta
viejos. Además, verificar que no haya un `expo start` del host ocupando el 8081,
o el contenedor no levanta y se sigue viendo el bundle viejo.

### Frontend — add-product ✅
- [x] Pantalla `(tabs)/nuevo-producto.tsx`: header con back, nombre + botón
      "Escanear", selector de ubicación, steppers de cantidad y mínimo, fecha de
      caducidad opcional y CTA. Vive dentro de `(tabs)` con `href: null` para que
      la bottom nav siga visible (como en el diseño) sin aparecer como pestaña.
- [x] El FAB de la despensa la abre, y si hay una ubicación filtrada la manda
      preseleccionada.
- [x] Alta = dos endpoints encadenados (`POST /products` → `POST /pantry`) en
      `useCreateProduct`, invalidando despensa, ubicaciones y lista de compras.
- [x] **Segundo estilo de campo** del diseño incorporado al design system:
      `Field` (h48/r12, borde neutro, label Inter 13) + `Stepper` + `Select`
      (hoja modal). El de auth (h52/r14, borde sage) sigue siendo `Input`.
- Verificado end-to-end: alta de "Manteca" (2, mín 1, Heladera) → el contador de
  Heladera pasó de 3 a 4 y la pantalla volvió sola a la despensa.

### Frontend — editar producto ✅
- [x] En la lista de una ubicación, cada producto **se toca para editar** y abre
      el mismo formulario del alta, precargado (`(tabs)/editar-producto.tsx`).
- [x] Se **quitó el `−/+` de la lista**: cambiaba el stock con un solo toque y era
      fácil modificarlo sin querer. Ahora la cantidad se muestra como dato (con
      ícono de lápiz) y se cambia en el formulario, que deja revisar antes de
      guardar.
- [x] `ProductForm` compartido por alta y edición, así los dos flujos son iguales.
- [x] Backend: `GET /api/pantry/:id` (faltaba para precargar el formulario).
- [x] **`PATCH /pantry/:id` ahora registra `ConsumptionLog`** cuando baja la
      cantidad. Antes solo lo hacía `adjust` (el del `−/+`), así que al cambiar a
      edición por formulario se habría perdido el historial de consumo — la base
      de la predicción del backlog. +3 tests (18/18).
- Verificado: editar Manteca de 2 → 1 guardó el cambio, disparó la sugerencia
  automática de compra y quedó registrado en `consumption_logs`.
- El endpoint `POST /pantry/:id/adjust` sigue en el backend (con sus tests) por si
  más adelante se suma un gesto rápido tipo swipe para descontar.

**Decisiones e items abiertos del alta/edición:**
- El diseño rotula el desplegable como "Categoría" con ejemplo "Lácteos y
  derivados", pero quedó como **"Ubicación"** por la decisión de unificar ambos
  conceptos. Si se quisieran las dos cosas, hay que reabrir esa decisión.
- El diseño **no tiene selector de unidad**, así que todo se crea como `unidad`
  aunque el backend soporta paquete/lata/kg/litro… Vale agregarlo al diseño.
- **Fecha de caducidad**: campo de texto con máscara DD/MM/AAAA en vez de picker
  nativo, para no sumar `@react-native-community/datetimepicker` sin confirmar
  antes que venga en Expo Go.
- El botón **"Escanear"** está pero avisa que todavía no está disponible: el
  escaneo real es el ítem ⭐ del backlog post-MVP.

### Frontend — shopping-list ✅
- [x] Pantalla `(tabs)/lista.tsx`: título con badge de faltantes, botón compartir,
      ítems **agrupados por ubicación**, checkbox, "X en stock / min Y" y cuánto
      comprar. Comprado = tachado + opacidad 0.6, como el diseño.
- [x] Compartir con el `Share` nativo de React Native (sin dependencias nuevas).
- [x] Backend: `GET /shopping` ahora incluye la **ubicación** y el **stock**
      (`pantryItem`) de cada producto — sin eso no se podía agrupar ni mostrar el
      subtítulo del diseño.
- [x] La sugerencia automática ahora propone **cuánto comprar** para volver al
      mínimo (`max(1, mínimo − stock)`) en vez de siempre 1. +2 tests (20/20).
- Verificado: 3 faltantes agrupados en Almacén/Heladera con los valores exactos
  del diseño; al marcar, se tacha, baja la opacidad y el badge pasa a 2.

### Frontend — agregar a la lista a mano ✅ (diseño `11:6`)
- [x] `BottomSheet` reutilizable (fondo atenuado, manija, esquinas redondeadas).
- [x] `AddManualSheet`: nombre, ubicación como *pills* (reusa `Chip`), stepper de
      cantidad y CTA. Se abre con un FAB en la lista.
- [x] Variante `tone="muted"` en `Field` y `Stepper` para los campos sobre hoja
      blanca (fondo gris y botones invertidos, como pide el diseño).
- [x] Backend: `ShoppingListItem.locationId` — los ítems manuales ahora tienen
      **ubicación propia**, así se agrupan igual que los automáticos. Antes solo
      podían heredarla de un producto, y a mano no hay producto detrás.
- Verificado: alta de "Servilletas" → la hoja se cierra sola y el ítem aparece
  agrupado. 6/6 checks de API (incluye ubicación inexistente → 400).

**⚠️ Gastar un rato en un bug fantasma:** el sheet "no cerraba" y estuve un buen
rato buscando la causa en el código (llegué a culpar al `Modal` de
react-native-web). En realidad **Metro estaba sirviendo un bundle viejo**: el
file watcher no vio los cambios sobre el bind mount de Windows. Ante un
comportamiento que no coincide con el código, **reiniciar primero el contenedor**
(`docker compose restart mobile`) y recién después investigar.

### Frontend — comprado y reponer ✅ (diseño `11:113`)
- [x] `ConfirmPurchaseSheet`: al tildar un ítem se pregunta si sumar lo comprado
      al stock, con stepper de "cantidad real comprada" y dos salidas
      ("Comprado y reponer" / "Solo tachar"). Destildar y los ítems sin producto
      no preguntan, porque no hay stock que reponer.
- [x] Backend `POST /shopping/:id/purchase` — **transaccional**: marca el ítem,
      suma al stock y recalcula la sugerencia, todo junto.
- [x] `Stepper` con variante `compact` (28px, sin marco) para el diseño de la hoja.
- 5 tests nuevos de `shopping.service` (26/26) + 5/5 checks de API + verificado
  en la app: stock a 3 y la lista sin pendientes.

**🐛 Bug de la regla de negocio, encontrado con esta pantalla:** la sugerencia
automática usaba `cantidad <= cantidadMinima`, así que un producto parado justo
en su mínimo quedaba sugerido **para siempre**: comprabas los 3 que pedía, el
stock llegaba a 3 y volvía a aparecer en la lista al instante. Ahora la
comparación es estricta (`<`): el mínimo es el piso que se quiere mantener, así
que estar en él ya está bien. Se actualizaron los tests y la etiqueta "Reponer"
de la despensa para usar el mismo criterio.

### Frontend — gestionar comprados ✅ (diseño `11:210`)
- [x] Sección **"Comprados"** plegable con badge de cantidad, separada de los
      pendientes. Los comprados muestran **"Agregado a despensa"** cuando la
      compra repuso stock.
- [x] **"Vaciar comprados"** con `ConfirmDialog` (tarjeta centrada, ícono de
      peligro y botón rojo) — nuevo componente reutilizable del design system.
- [x] Backend: campo `ShoppingListItem.repuesto` (para saber si la compra sumó
      stock) y `DELETE /shopping/purchased` para el borrado masivo. +2 tests (28/28).
- Verificado: cancelar conserva, eliminar borra solo los comprados y deja los
  pendientes; el subtítulo distingue repuesto de solo tachado.

**⚠️ Diferencia con el diseño:** `11:210` titula la sección de pendientes como
"Pendientes" (lista plana), pero los otros tres diseños de esta pantalla
(`2:210`, `11:6`, `11:113`) los agrupan por ubicación (Almacén, Frescos…), que es
lo útil recorriendo el súper. Se mantuvo el **agrupado por ubicación** para los
pendientes y se agregó "Comprados" como sección aparte. Si se prefiere la lista
plana, es un cambio de pocas líneas.

### Frontend — ai-recipes ✅
- [x] Pantalla `(tabs)/recetas.tsx`: eyebrow "Vesta AI Suggest", banner con el
      conteo, tarjetas con pill de match, tiempo y dificultad, y CTA naranja.
- [x] Backend: la IA ahora estima **tiempo y dificultad** (nuevo en el prompt y
      en el schema Zod, guardados en `recipes`).
- [x] **Match de ingredientes** ("4/8 ingredientes"): se calcula al listar
      comparando los ingredientes de la receta con la despensa (coincidencia
      parcial en ambos sentidos, porque "tomate" vs "Tomate triturado" no calzan
      exacto). No se guarda, para que no quede viejo al cambiar el stock.
- [x] Design system: variante `accent` del `Button` (naranja, con sombra) y
      soporte de ícono; tokens `accentSoft` y `shadows.accentButton`.
- Verificado contra Gemini real: 3 recetas con match/tiempo/dificultad, el botón
  suma más (3 → 6) y el banner se actualiza solo. Tests 30/30.

**Detalles resueltos en el camino:**
- El campo calculado no llegaba al JSON: Sequelize serializa solo `dataValues`,
  así que `conDisponibilidad` devuelve **objetos planos** en vez de instancias.
- El `Button` ocultaba el texto al cargar y solo dejaba el spinner. Con la IA
  tardando ~10s eso no explicaba nada: ahora muestra spinner **y** texto
  ("Pensando recetas…").
- Un refactor mandó a la IA los nombres en minúscula; lo detectó un test. El
  lowercase quedó solo para comparar.

**⚠️ Gap con el diseño:** las tarjetas muestran una **foto del plato** que no
tenemos: Gemini devuelve texto, no imágenes. Va un marcador con la identidad de
la sección (fondo `accentSoft` + ícono de cubiertos). Para tener fotos habría
que sumar un banco de imágenes o generación de imágenes, ambos con costo.

### Fix — el formulario de alta arrastraba datos ✅
- **Síntoma:** cargabas un producto en Heladera y, al volver a agregar otro, el
  formulario aparecía con los datos del anterior y había que borrar todo.
- **Causa:** el tab navigator deja la pantalla **montada**, y los `useState` de
  `ProductForm` solo leen `initialValues` al montar. Misma raíz hacía que la
  **ubicación preseleccionada** también quedara vieja al entrar desde otra.
- **Fix:** `useFocusEffect` cambia una `key` en cada foco, así el formulario se
  remonta limpio (y con la ubicación correcta). Igual criterio en la edición,
  combinando la key con el id del ítem.
- Verificado reproduciendo el caso: tras guardar "Fideos", reentrar deja el
  formulario vacío con Heladera preseleccionada; la edición sigue precargando.

### Frontend — recipe-detail ✅
- [x] Pantalla `(tabs)/receta.tsx`: hero con back flotante y tag "AI Recomendado",
      stats rápidos (⏱️ tiempo · 👥 porciones · 🥗 dificultad), ingredientes
      marcados **En Despensa** / **Falta comprar**, y pasos numerados.
- [x] Las tarjetas del listado abren el detalle.
- [x] Backend: campo `porciones` (nuevo en el prompt, el schema y la tabla),
      `ingredientesDetalle` con el estado de cada ingrediente y
      `GET /recipes/:id`. El contador del listado se deriva del mismo detalle,
      así no hay dos lógicas de matcheo. +cobertura (30/30).
- [x] Se cargó **Inter Medium**, que el diseño usa en las filas de ingredientes.
- Verificado contra Gemini real: 3 de 7 ingredientes en despensa, 4 pasos, y el
  back vuelve al listado.

**Adaptación:** el diseño muestra un tercer stat "🥗 Saludable" (una etiqueta que
la IA no genera). Va la **dificultad**, que sí tenemos y aporta información real.

**Oportunidad (no estaba en el diseño):** los ingredientes marcados "Falta
comprar" son candidatos naturales a un botón "agregar a la lista"; el endpoint ya
existe (`POST /shopping`).

### Rediseño de Figma (2026-08-18) — EN CURSO
El diseño se actualizó: `pantry-home` cambió y hay 2 pantallas nuevas.

**Hecho:**
- [x] `pantry-home` rediseñada: encabezado "Mis Ubicaciones" con subtítulo y botón
      `+`, ubicaciones en **lista vertical** (filas sin borde) con botón `⋯` por fila.
- [x] CRUD de ubicaciones en la app (`LocationSheet` con selector de ícono,
      menú de opciones, confirmación de borrado). El backend ya lo soportaba.
- [x] Token `textSoft` (#6b7280) para los subtítulos de sección.
- Verificado: la lista renderiza y **crear una ubicación funciona** (se creó
  "Alacena" y apareció en la lista).

**🐛 BUG RESUELTO — la hoja inferior no se cerraba.** El `BottomSheet` se mejoró
con animación de entrada/salida y se desmonta al terminar la animación. En web el
callback de `Animated...start(cb)` no llegaba, así que `mounted` nunca pasaba a
false: el estado se cerraba pero la hoja seguía en pantalla. Tres correcciones:
1. `mounted` salió de las dependencias del `useEffect` (el efecto lo modifica
   adentro y se reentraba a sí mismo).
2. `useNativeDriver` ahora es `Platform.OS !== 'web'` (en web no existe).
3. **Respaldo por tiempo**: si el callback no llega, un `setTimeout` desmonta
   igual. Es lo que finalmente destrabó el caso.
- Diagnóstico clave: se imprimió el estado en pantalla y se vio que `sheetOpen`
  **sí** pasaba a false — eso descartó el manejo de eventos y apuntó al desmontaje.
- Verificado: abre/cierra dos veces seguidas, crear ubicación cierra la hoja y el
  menú `⋯` abre bien.

**Pendiente del rediseño:**
- [ ] `fab-camera`: botón de cámara elevado en el centro de la bottom nav.
- [ ] `profile-settings-private` (`22:59`) — pantalla nueva.
- [ ] `invite-member` (`22:9`) — pantalla nueva; el backend **no tiene**
      endpoints de invitación (hoy solo `GET /household`).

### Rediseño — listas múltiples + sugerencias ✅ (diseño `2:210` rediseñado, `26:580`)
De **una lista implícita por hogar** a **N listas creables**, más una tarjeta de
sugerencias de lo que está por vencer o bajo el mínimo.

- [x] Modelo `ShoppingList` + `ShoppingListItem.listId`. Borrar una lista se lleva
      sus ítems (`onDelete: CASCADE`); la despensa no se toca.
- [x] **Migración de datos** en `models/index.ts`: corre *antes* de `sync`, agrega
      `list_id` nullable, reparte los ítems sueltos en una lista "Mi lista" por
      hogar y recién ahí la endurece a NOT NULL. Idempotente.
- [x] `suggestion.service` **calcula** las sugerencias al leer, sin filas propias:
      stock `< mínimo` **o** vence dentro de 7 días (`DIAS_POR_VENCER`).
- [x] Pantalla `(tabs)/lista.tsx` como **acordeón**: "Mis Listas" + botón `+`,
      tarjetas plegables con sus ítems y "Agregar producto" al pie. Menú `⋯` por
      lista (renombrar / eliminar con `ConfirmDialog`).
- [x] `SuggestionsCard` fija arriba, tintada de marca; cada ítem se **pasa a una
      lista** con `+` (hoja `PickListSheet`) en vez de tildarse.
- [x] API nueva: `/shopping/lists`, `/shopping/lists/:id/items`,
      `/shopping/lists/:id/suggestions`, `/shopping/items/:id`, `/shopping/suggestions`.
- Verificado: unit tests 61/61 (eran 30), smoke de API 26/26 (incluye aislamiento
  entre hogares) y el flujo completo en el navegador — pasar "Yogur Griego" a una
  lista lo saca de sugerencias, lo agrega a la lista y actualiza el badge.

**⚠️ El vencimiento es time-driven, y eso cambió la arquitectura.** La sugerencia
automática se materializaba en una fila desde `reconcileAutoSuggestion`, enganchada
a las escrituras de despensa. Eso no sirve para vencimientos: **nadie escribe en la
DB cuando una fecha simplemente llega**, así que un producto que vence mañana no
aparecería hasta que alguien tocara su stock. Por eso las sugerencias ahora se
**calculan al leer** — sin cron y siempre al día. `reconcileAutoSuggestion` se
eliminó junto con sus tests, reemplazados por `suggestion.service.test.ts` (17
casos, cubren el mismo intent más los vencimientos).

**⚠️ Ordenar por `createdAt` es inestable.** Las tres listas aparecían en orden
arbitrario: el `DATETIME` no guarda fracciones de segundo, así que varias listas
creadas en el mismo segundo empatan y el orden queda a criterio de MySQL. Se ordena
por `id`, que es el mismo orden de creación pero estable. Mismo criterio adentro de
cada lista.

**Diferencias con el diseño (decididas con el usuario):**
- El diseño no tiene lista automática: pone vencimientos y mínimos en
  `notifications` (`2:440`) como alertas. Se optó por una **tarjeta de sugerencias**
  fija en el acordeón; su UI **no está en Figma**, se armó con los tokens existentes.
- **Se eliminó el agrupado por ubicación** de los pendientes: el rediseño muestra
  los ítems planos dentro de cada tarjeta.
- El `+` de "Mis Listas" está inconsistente entre frames: botón chico de 36px en
  `2:210` y FAB abajo a la derecha en `26:580`. Se siguió `2:210`.

**Pendiente de este rediseño:**
- [ ] `11:6` (add-manual), `11:113` (confirm-purchase) y `11:210` (purchased)
      siguen dibujados sobre la lista única vieja. Las hojas funcionan igual, pero
      el fondo del diseño ya no corresponde. `11:6` además **no tiene selector de
      "a qué lista"** — hoy se resuelve abriendo la hoja desde la lista destino.

### Frontend — alertas e insights ✅ (diseño `2:440`, vacío `26:687`)
- [x] Pantalla `(tabs)/alertas.tsx`: tarjetas con caja de ícono tintada
      (ámbar por vencer · terracota stock bajo · verde recetas) y el "💡 Vesta tip
      del día" al pie.
- [x] `alert.service` **deriva** las alertas: reusa `suggestion.service` para
      vencimientos y mínimos, y `recipe.service` para avisar de una receta que se
      puede cocinar **entera** con lo que hay. `GET /api/alerts`.
- [x] Tips fijos que rotan por día del año — no se llama a la IA: no dependen del
      hogar y sería gastar presupuesto y latencia al pedo.
- [x] Tokens nuevos `warning` (#f59e0b) y `warningSoft` (#fef3c7), sacados del
      diseño. Los otros dos tintes ya eran `accent`/`brand`.
- [x] **Entrada a la pantalla**: campana con badge en el header de la despensa.
      No está en ningún diseño (igual que pasó con invitar-miembro): sin eso no se
      llega desde ningún lado.
- 6 tests nuevos de `alert.service` (67/67) + verificado en el navegador.

**⚠️ El "Limpiar" del diseño no se implementó.** Las alertas se derivan de la
despensa, así que borrarlas las haría volver en el próximo refresh. Para que
funcione hay que persistir los descartes (una tabla de dismissals con su fecha).
Mismo motivo por el que las sugerencias no se pueden borrar a mano.

**⚠️ Redacción cambiada respecto del diseño.** El diseño dice "Stock mínimo
superado / Espinacas Frescas **bajaron** de stock". Poner el nombre del producto
como sujeto obliga a concordar en número y no sabemos si es singular o plural
("Espinacas Frescas bajó"). Además, con dos productos bajo el mínimo el título
genérico se repetía idéntico. Quedó: título `<Producto> bajo el mínimo`, bajada
"Quedan X de un mínimo de Y".

### Frontend — estados vacíos ✅ (`26:509`, `26:580`, `26:636`, `26:687`)
- [x] Componente `EmptyState` en `components/ui`: ilustración 110 con tinte
      configurable, título, bajada y CTA opcional.
- [x] Usado en las cuatro pantallas con el copy exacto del diseño. El de recetas
      es el único con botón ("Ir a mi despensa").

**⚠️ Los cuatro diseños están inconsistentes entre sí:** radio 24 vs 28, gap 20 vs
24, título 20 vs 22px, bajada `#6b7280` vs `#4b5563`, y el glifo a 50px en
despensa pero a 40 en recetas y alertas. Se unificaron con los tokens existentes;
si el diseño se empareja, se ajusta en un solo lugar.

### Frontend — Pantallas pendientes
- [ ] `26:11` success-toast · `26:78` delete-product-modal · `26:145` edit-product
      (rediseño) · `26:236` category-detail · `26:358` scanner · `26:391`
      forgot-password · `26:421` search-results.

**🐛 Bug encontrado de paso (sin arreglar):** cualquier ruta con `:id` devuelve
**500** si el id no es numérico. `Number('abc')` da `NaN`, que entra crudo al
`where` de Sequelize y MySQL falla con "Unknown column 'NaN'". Afecta a location,
pantry, product, recipe, household y shopping. Debería ser un 404. El arreglo es
un helper `parseId` en `utils/` y reemplazar los `Number(req.params.id)`.

**Gaps diseño ↔ backend detectados:**
- ✅ resuelto: Category→Location + `productCount` + `icono` + ubicaciones por defecto.
- ✅ resuelto: perfil editable — `User` ganó `apellido`, `telefono` y `avatarUrl`,
  más `PATCH /api/auth/me`.
- ✅ resuelto: invitaciones de hogar — modelo `HouseholdInvitation` + endpoints
  `GET/POST/DELETE /api/household/invitations` y `POST .../accept`.
- [ ] `avatarUrl` existe como columna pero **nadie la carga**: falta subida de
  imagen (elegir dónde se guardan los archivos). Hoy el avatar muestra iniciales.
- [ ] La invitación **no manda mail** (no hay proveedor SMTP configurado): se
  genera un código de 8 caracteres para compartir a mano. Al conectar un
  proveedor no cambia nada más, solo se manda ese mismo código.
- [ ] Aceptar una invitación **mueve** al usuario de hogar; el hogar viejo queda
  sin miembros pero con su despensa (no se borra nada). Definir qué queremos.
- [ ] Falta pantalla para **usar** un código (unirse a un hogar). Hoy el endpoint
  `POST /api/household/invitations/accept` existe pero no hay UI que lo llame.
- [ ] Pantalla `notifications` no tiene endpoint (era post-MVP: vencimientos).

### Rediseño del perfil (21/08, `22:59` actualizado)
- El perfil pasó de **formulario siempre editable** a **vista de lectura** con
  pares label/valor y divisores. "Editar perfil" (pill con lápiz) convierte esos
  mismos campos en inputs y muestra "Guardar Cambios"; "Cancelar" descarta.
  No inventé una pantalla aparte: el diseño no la trae y el toggle alcanza.
- **Teléfono ya no está** en el diseño, así que salió de la pantalla. La columna
  `telefono` sigue en el backend y `PATCH /auth/me` la acepta: no rompe nada y
  está si algún día vuelve.
- Card nueva "sobre el proyecto" con el texto del diseño, la autoría y el botón
  de Cafecito. El link sale de `EXPO_PUBLIC_CAFECITO_URL` (por defecto la home
  de Cafecito) para no dejar una cuenta hardcodeada.
- El diseño muestra una foto real en el avatar; seguimos con iniciales porque no
  hay subida de imágenes (ver el pendiente de `avatarUrl`).

**Ajustes sobre el rediseño (pedidos al probarlo):**
- El pill de editar se salía de la tarjeta. Dos causas: los hijos de un flex en
  React Native **no se encogen solos**, y `FormScreen` mete `paddingHorizontal: 32`
  mientras estos diseños piden 24. Corregido el padding en perfil e invitar-miembro
  (no en `FormScreen`, que lo comparte con login/register).
- Aun con eso **"Editar perfil" no entra en una línea en ningún teléfono**: el
  título mide 174px y el pill 123px, y la tarjeta da 279px a 375px de ancho (306
  a 402px, el ancho del frame de Figma). Se acortó a **"Editar"** (78px), que
  entra en los dos. El header además tiene `flexWrap` por si algún día el texto
  crece (accesibilidad, otro idioma).
- "Cerrar Sesión" pasó **adentro** de la tarjeta de perfil, separado por un divisor.
- El nombre del autor linkea a https://luciano-portafolio.vercel.app/ .

### Auditoría de seguridad — 3 arreglos (26/08)
El usuario pasó un `audit_report.md` (revisión externa del backend/frontend).
Por pedido explícito **no se tocó** lo de API keys en `.env` ni el CORS
abierto (`CLIENT_URL=*`) — quedan afuera a propósito. Del resto:

- **Rate limiter en `/auth/login`** (`config/rateLimit.ts`, `routes/auth.ts`):
  10 intentos / 15 min, keyed por IP+email — así frena fuerza bruta contra una
  cuenta puntual sin bloquear a otras personas de la misma IP (red hogareña).
- **Guardrail de JWT secrets en producción** (`config/config.ts`): si
  `NODE_ENV=production` arranca con un secret que matchea un patrón de
  placeholder (`cambiar`, `dev_secret`, etc.), revienta al boot en vez de
  arrancar con tokens forjables. Verificado en ambas direcciones con un
  chequeo aislado (revienta con placeholder, no revienta con secret random).
- **Refresh token hasheado en la DB** (`auth.service.ts`): mismo patrón
  SHA-256 que ya se usaba para el código de reset de contraseña. Si se filtra
  un dump de la base, el refresh token guardado no sirve para armar sesiones.

Al escribir los tests de esto salió un detalle preexistente (no introducido
acá): dos JWT emitidos con el mismo payload dentro del mismo segundo (`iat`
tiene resolución de 1s) salen **byte-idénticos** — un test que asumía "rotar
siempre da un token distinto" fallaba de forma intermitente por eso. No es un
problema real (dos sesiones humanas nunca refrescan en el mismo instante), así
que se ajustó el test para no depender del timing en vez de tocar la emisión
de tokens.

Ítems del audit que se evaluaron y se dejaron afuera a propósito: password
policy más estricta (el propio audit lo marca como opcional, es más una
decisión de producto que un bug) y mover el email de soporte hardcodeado a
una constante (cosmético). El de `ScrollView`→`FlatList` en listas largas es
real pero más grande — queda como tarea aparte.

Verificado: `npx tsc --noEmit` limpio, suite completa 117/117 (2 skip, sin
cambios) — 4 tests nuevos para el refresh token.

### Backend + MySQL a Railway, se deja Render (25/08)
Render no tiene MySQL administrado, así que hacía falta un segundo proveedor solo
para la base. En vez de repartir el hosting entre dos (backend en Render, DB en
Railway), se consolida todo en Railway: un solo dashboard, una sola factura, y
backend↔DB por la red interna del proyecto en vez de cruzar internet entre dos
proveedores.

- **`backend/Dockerfile` reescrito a build de dos etapas.** Antes corría
  `npx tsx src/server.ts` directo (modo dev, sin compilar). Ahora: una etapa
  compila TS→JS (`npm run build`), la otra copia solo `dist/` + dependencias de
  producción (`npm ci --omit=dev`) y corre `node dist/server.js` como usuario
  `node` (no root). Imagen más chica y arranque sin `tsx` de por medio.
- **`config.ts` ahora prioriza `PORT` sobre `BACKEND_PORT`.** Railway asigna el
  puerto por esa variable y le enruta el tráfico ahí; si el server seguía
  escuchando solo en `BACKEND_PORT` (que no existe fuera de docker-compose), el
  healthcheck de Railway fallaba y el deploy nunca quedaba arriba.
- **`backend/railway.json` nuevo**: build por Dockerfile, healthcheck en
  `/api/health` (reintentos con `ON_FAILURE`).
- **`scripts/backup-mysql.sh --ejecutar ARCHIVO.sql`**: modo nuevo para correr un
  `.sql` suelto (sin gzip) contra local o remoto. Hace falta porque Railway no
  corre `db/init-01.sql` solo al crear la base, a diferencia del
  `docker-entrypoint-initdb.d` local — hay que cargarlo a mano una vez.

Verificado: `npm run build` compila sin errores; se levantó `dist/server.js` con
`PORT=5555` y `/api/health` respondió `200` con `db: "up"`.

**Deployado y verificado (25/08).** Dos bugs reales en el camino, ninguno del
lado de MySQL — el plugin de Railway no necesita ninguna config, se crea
funcionando solo:

- **Faltaba `Root Directory = backend`.** Se había puesto el `Dockerfile Path`
  (`/backend/Dockerfile`) pero no el Root Directory, y son cosas distintas: el
  primero solo le dice a Railway *dónde está* el archivo, el segundo define el
  **contexto del build** (de dónde salen los `COPY`). Sin el Root Directory el
  contexto era la raíz del repo, que no tiene `package.json` →
  `npm ci` fallaba con `EUSAGE` a los 7 segundos. Con `Root Directory = backend`
  buildeó bien.
- **`DB_NAME`, `DB_USER` y `DB_PASSWORD` resolvían a `""` en silencio.** Al
  armar las referencias con el picker de Railway (`{{` → elegir servicio →
  variable), tres veces el valor quedó guardado **sin el prefijo del
  servicio** — `${{MYSQL_ROOT_PASSWORD}}` en vez de
  `${{MySQL.MYSQL_ROOT_PASSWORD}}`. Sin el prefijo, Railway busca esa variable
  *dentro del propio Vesta* (donde no existe) y la resuelve como string vacío,
  sin error visible en ningún lado. Como `config.ts` usa `??` (no chequea
  string vacío), el server arrancaba igual pero con usuario/contraseña/base
  vacíos — `/api/health` respondía `200` con `db: "down"` y **sin ningún log**,
  porque el `console.warn` de `connectDatabase()` solo corre en dev. Se
  encontró revisando el valor *resuelto* de cada variable una por una en la
  pestaña Variables (mostraba `<empty string>`, no un error).
- **Schema cargado por túnel, no por acceso público.** En vez de exponer MySQL
  a internet (`Add Public Access`, que Railway cobra como egress y expone la
  base a cualquiera con el connection string), se usó
  `railway connect MySQL` — abre un túnel SSH cifrado sin exponer nada — y una
  vez en el prompt, `source db/init-01.sql;`. Hizo falta instalar el cliente
  `mysql` local y generar una clave SSH (`ssh-keygen -t ed25519`) la primera
  vez.
- `eas.json` (`preview` y `production`) actualizado con el dominio real:
  `https://vesta-production-6f48.up.railway.app/api`.

Verificado end-to-end: `/api/health` → `{"db": "up"}`; `SHOW TABLES;` → 12/12
tablas esperadas.

### El código de invitación no lo usaba nadie (25/08)
El flujo tenía una inconsistencia: a quien invitaba se le mostraba un código
grande para compartir, pero a la persona invitada **la invitación le aparecía
sola en el perfil** (el backend la busca por email) y nunca se le pedía nada.
Peor: **no existía ninguna pantalla donde escribir un código**, así que si se lo
pasaba, no tenía dónde ponerlo.

Quedó así porque se construyó en dos etapas: primero el código era el único
camino, después se agregó `/invitations/mine` y el código quedó de adorno.

Se invirtió el énfasis en vez de borrarlo, porque hay un caso donde sí importa:
si invitás a `juan@gmail.com` pero su cuenta es `jperez@gmail.com`, no hay match
por email y esa invitación es invisible para siempre.

- La hoja de invitar ahora dice **"le va a aparecer en su perfil"** y el botón
  comparte un aviso, no un código.
- El código quedó abajo, como respuesta a "¿No le aparece?".
- **Nueva pantalla para escribir el código** (Perfil → "Unirme con un código"),
  que antes no existía. Verificado: con correos distintos no le aparece sola,
  pero con el código a mano entra igual.

### Borrado de cuenta + backups (25/08)
- **`DELETE /api/auth/me`** con confirmación por contraseña, y la hoja en el
  perfil. Era el bloqueante duro de Google Play: una app que deja crear cuenta
  tiene que dejar borrarla desde adentro.
- Qué pasa con el hogar al borrarse:
  - Última persona → se borra el hogar entero (despensa, listas y recetas se van
    en cascada). No tendría sentido dejarlos sin dueño.
  - Quedan otras y se va quien administra → el rol pasa a la más antigua. Si no,
    el hogar quedaría sin nadie que pueda invitar ni sacar miembros.
  - **El historial de movimientos NO se borra**: `activity_logs.user_id` queda en
    NULL pero conserva el nombre, así el resto no pierde el registro de su
    despensa. 7 tests.
- **`scripts/backup-mysql.sh`**: dump comprimido, local o remoto (`--remoto`),
  con restauración (`--restaurar`) que pide escribir el nombre de la base.
  Retiene 14 días. `backups/` va al .gitignore: un dump tiene datos de usuarios.
  - Dos cosas que salieron de probarlo: con `set -e` a secas, un dump fallido
    cortaba el script antes de los chequeos y **dejaba un .gz de 20 bytes que
    parecía un backup válido**; y la contraseña iba por `-p` en la línea de
    comandos, visible en `ps`. Ahora se atrapa el error y se borra el archivo, y
    la contraseña viaja por `MYSQL_PWD` dentro del contenedor.

### Volver al hogar propio + historial + ícono (25/08)
- **Salir del hogar devuelve la despensa propia.** Antes, a quien sacaban le
  creaban un hogar vacío y el suyo quedaba huérfano para siempre. Ahora `users`
  guarda `household_origen_id` (se llena al aceptar la invitación) y al salir
  vuelve ahí, con sus productos intactos. Solo si ese hogar ya no existe se crea
  uno nuevo. Verificado: en familia ve "Leche", al salir recupera "Café del hijo".
- **`POST /household/leave`**: salir por voluntad propia, no solo que te saquen.
  Quien administra no puede irse dejando gente adentro (el hogar quedaría sin
  nadie que pueda invitar ni sacar miembros).
- **Historial de movimientos** (`activity_logs` + `GET /api/activity` + pantalla
  `historial`, con botón en el perfil). Registra alta/edición/borrado de
  productos y los movimientos de stock, con quién y cuánto.
  - Se copia `actor_nombre` además del `user_id`: si esa persona se va del
    hogar, el historial tiene que seguir diciendo quién hizo qué.
  - `registrar()` **nunca tira**: es un registro, no parte de la operación. Si
    falla escribir el historial no tiene por qué fallar la compra.
  - El texto ("consumió Leche") se arma en la app, no se guarda: así se puede
    cambiar la redacción sin migrar datos.
- **Ícono de la app** desde `vesta-logo.svg`. Se rasterizó con Edge headless a
  1024px y se generaron `icon`, `android-icon-foreground` (con 18% de aire, que
  Android recorta), `splash-icon` y `favicon`. El SVG traía un rect `#1E1E1E` del
  artboard de Figma detrás del logo: se saca antes de rasterizar.
- **Login, registro y recuperación usan la palabra "Vesta"** y no el cuadrado
  (`<Logo variant="wordmark">`). El cuadrado queda para el ícono de la app.
- **Bug preexistente arreglado:** `alert.service` calculaba "mañana" con la hora
  del sistema en vez de la zona del hogar, y los tests tenían su propio helper de
  fechas en UTC. El test fallaba **según la hora del día** (después de las 21:00
  contaba un día de más). Ahora todos usan `utils/fecha.handle`.

### Grupos familiares — revisión y arreglos (23/08)

Se revisó el backend que "en teoría ya estaba" y **tenía tres problemas reales**,
todos demostrados con tests antes de arreglarlos:

1. **Aceptar una invitación no cambiaba nada.** El `householdId` salía del JWT,
   que se firma una vez y nunca se actualiza. Quien se unía a un hogar seguía
   viendo su despensa vieja hasta volver a iniciar sesión, y quien era expulsado
   conservaba el acceso hasta que venciera su token. Ahora `auth.middleware` lee
   el hogar **de la base** en cada request. Cuesta una consulta por PK; a cambio
   el hogar que ve la app es siempre el de verdad.
2. **Invitar dos veces a la vez creaba dos invitaciones** para la misma persona
   (test: `expected 2 to be 1`). El chequeo de "ya hay una pendiente" y el INSERT
   no eran atómicos. Ahora va todo en una transacción con la fila del hogar
   bloqueada.
3. **Canjear el mismo código dos veces a la vez** era no determinista. Ahora la
   invitación se bloquea dentro de la transacción y el UPDATE exige que siga en
   `pendiente`: entra uno solo, el otro recibe "El código no es válido".

**Además, un duplicado que apareció al probar con tres usuarios:** dos personas
cargando "Pan" al mismo tiempo creaban **dos productos idénticos**, cada uno con
su stock. `product.create` ahora reusa el producto que ya existe si el nombre
normalizado coincide (misma regla que la lectura de recibos), dentro de una
transacción con el hogar bloqueado. Verificado: de 2 productos pasó a 1.

⚠️ **Los tests corren sobre SQLite, que no soporta transacciones concurrentes**
("cannot start a transaction within a transaction"). Por eso lo que depende de
bloqueos de fila está marcado `skip` en `household-concurrencia.test` y se
verificó a mano contra MySQL real. Vale para cualquier cosa de concurrencia que
se agregue más adelante.

**Endpoints nuevos** (no existían y los diseños los piden):
- `GET /household/invitations/preview?codigo=` — a qué hogar entra, quién lo
  invitó y qué deja atrás, **antes** de aceptar.
- `GET /household/invitations/mine` — las que me llegaron a mí.
- `POST /household/invitations/reject` — rechazar (estado `rechazada`).
- `DELETE /household/members/:id` — sacar del hogar. Solo quien administra, y
  nunca a sí misma. A quien sacan **se le crea un hogar propio con sus 6
  ubicaciones**: `household_id` es NOT NULL y además tiene que poder seguir
  usando la app.
- Las invitaciones ahora guardan un `nombre` opcional ("Tío Andrés"), como el diseño.

**Pantallas:** `gestion-familiares` (49:77) reemplaza a la vieja invitar-miembro,
y `invitacion` (49:13) para la invitación recibida. Desde el perfil se entra a la
gestión y, si hay una invitación pendiente, aparece un aviso arriba.

**Decisión abierta:** al unirse a otro hogar, el hogar anterior **no se borra**
(queda sin miembros pero con su despensa). Preferí no hacer desaparecer datos sin
aviso; la pantalla de invitación avisa cuántos productos deja atrás. Si preferís
que se borre cuando queda vacío, es un cambio chico.

### Recuperación de contraseña con Resend (23/08)
- `POST /auth/forgot-password` y `POST /auth/reset-password`, con limiter propio
  de 5 por hora: cada pedido manda un mail, y sin tope se puede quemar la cuota
  o usar la app para llenarle la casilla a alguien.
- Se manda un **código de 6 caracteres**, no un link. Un link tendría que abrir
  la app (`vesta://`) y varios clientes de mail bloquean los esquemas propios;
  para un link web haría falta un dominio que todavía no hay.
- **Seguridad:** el código se guarda hasheado (SHA-256), vence en 30 minutos, es
  de un solo uso, pedir uno nuevo invalida el anterior, y al cambiar la
  contraseña se borra el refresh token (si alguien estaba adentro con la vieja,
  queda afuera). La respuesta es idéntica exista o no la cuenta, para que nadie
  pueda averiguar qué direcciones están registradas. 10 tests.
- **Límite del plan gratuito de Resend:** sin dominio verificado, la API solo
  acepta enviar a `luchoolopez2810@gmail.com`. A cualquier otra dirección
  responde 403. Verificado en vivo. Cuando eso pasa **en desarrollo**, el mail se
  vuelca a la consola para poder seguir probando; en producción no, porque sería
  filtrar códigos a los logs.
- Pantallas: `recuperar` (`26:391` de Figma) y `nueva-contrasena` (sin diseño,
  hecha con el mismo lenguaje visual). Login linkea a la primera.

### Schema en SQL + política publicada (23/08)
- **`db/init-01.sql` pasa a ser la fuente de verdad del schema**, con las 11
  tablas escritas a mano. Era un placeholder de la fase 0.
- **Por qué:** `sync({ alter: true })` recreaba los índices en cada arranque sin
  borrar los viejos. La base de dev tenía **34 índices en `users`** y 21 en
  `household_invitations` (19 UNIQUE duplicados sobre `codigo`). MySQL admite 64
  por tabla: en producción se rompía solo. Con el SQL nuevo son 3 y 4.
- `sync({ alter })` quedó **desactivado por defecto**. `DB_SYNC=alter` lo
  reactiva puntualmente en desarrollo; en producción nunca.
- Verificado: la base se crea de cero desde el SQL, los modelos escriben y leen
  contra ese schema, y `sync()` en modo seguro no agrega índices.
- Incluye `password_reset_tokens` (guarda el **hash** del token, no el token) para
  el cambio de contraseña que viene.
- **La política ahora vive en https://vesta-privacidad.vercel.app/** (`index.html`
  en la raíz del repo). Se sacó la pantalla `/privacidad` de la app: había dos
  documentos que mantener sincronizados a mano. El registro y el perfil abren esa
  URL, que es la misma que se le declara a Google Play.

### Logo + política de privacidad (21/08)
- **Logo** (`41:6 logo-vesta`): componente `ui/Logo`, cuadrado brand con "Vesta"
  en **Abril Fatface** (la fuente del diseño; antes el wordmark usaba Philosopher,
  que quedó sin uso). El radio y el tamaño del texto se guardan como fracciones
  del lado, así el logo se ve igual en cualquier tamaño. Se usa en onboarding,
  login y registro.
- **Política de privacidad**: pantalla `/privacidad`, linkeada desde el checkbox
  del registro. Es **ruta pública**: el gate de `_layout` la deja pasar con o sin
  sesión (si no, no se podría leer antes de tener cuenta).
- El texto describe lo que la app hace de verdad, incluido lo importante: **las
  fotos de los recibos se mandan a Google Gemini** y **no se guardan**, y para las
  recetas se le mandan los nombres de los productos (nunca datos de la cuenta).
- `User.politicaAceptadaEn` guarda **la fecha** y no un booleano: si la política
  cambia, hay que saber qué versión aceptó cada persona para volver a pedirla.

### Headers translúcidos + perfil más compacto (21/08)
- **Perfil más corto**: la tarjeta arrancaba a 180px del borde. Ahora arranca a
  **144px**. Se bajó el padding vertical del `ScreenHeader` (16→10, afecta a
  todas las pantallas de detalle) y el avatar pasó de 80 a 64.
- **Headers translúcidos al scrollear** (idea tomada de la navbar de Stixian):
  el header queda **fijo** por encima del contenido y, apenas se pasa el umbral
  de 12px, aparece un fondo con desenfoque + borde inferior. Arriba de todo es
  transparente.
  - `useHeaderScroll` cambia el estado **una sola vez al cruzar el umbral**, no
    en cada píxel: si no, serían 60 re-renders por segundo scrolleando.
  - `HeaderFondo` es una capa aparte **detrás** del contenido del header: si el
    `BlurView` envolviera al título, lo desenfocaría también.
  - En Android `expo-blur` es caro, así que ahí va un fondo casi opaco: se ve
    parecido y no cuesta nada.
  - Como el header flota, las pantallas reservan su alto con `paddingTop`
    (`ALTO_HEADER` en las de detalle, `ALTO_HEADER_DESPENSA` en la despensa).

### Ajustes de UX + testing del frontend (21/08, noche)
- **Perfil**: se sacaron la subida de foto (queda solo el avatar con iniciales) y
  el botón de agregar miembros. `invitar-miembro` y sus endpoints siguen en el
  código, pero **ya no se llega desde ningún lado**: la pantalla quedó huérfana
  a propósito hasta que se decida reactivar la función.
- **Select**: la lista se despliega con animación de alto + opacidad y la flecha
  rota (antes aparecía de golpe). Para animar el alto hay que conocerlo: las
  opciones se miden con `onLayout` en una capa absoluta y el contenedor las
  recorta mientras crece. Cerrada queda sin toques y fuera del lector de pantalla.
- **BottomSheet**: se sube junto con el teclado (`keyboardWillShow` en iOS) y se
  le recorta el alto máximo, así deja de quedar tapada al editar. Se sacó el
  `automaticallyAdjustKeyboardInsets` del scroll interno para no compensar dos veces.

### Testing del frontend
- `jest-expo` + `@testing-library/react-native`, `npm test` en `mobile/`.
  **41 tests** en 5 suites: `fecha`, `perfil`, `Select`, `BottomSheet`, `receipt.api`.
- Se extrajo a `utils/perfil.ts` el cálculo de "qué cambió" del perfil, que estaba
  dentro del componente y no se podía probar sin renderizar la pantalla.

**Tres cosas que costaron y conviene recordar:**
1. En RNTL 14 `render` es **asíncrono**: sin `await` devuelve una promesa y las
   queries fallan con "render function has not been called".
2. `fireEvent.press` **no dispara** el `onPress` de un `Pressable` (RN lo maneja
   con eventos de responder). Hay que usar `userEvent`, que además deja correr
   las animaciones con timers reales.
3. Los cambios de estado que vienen de un listener nativo necesitan
   `await act(async () => ...)`; con `act` sincrónico el re-render no se aplica.
- `lucide-react-native` se publica como `.mjs` y jest no transpila esa extensión:
  está mockeado en `jest.setup.ts` con un Proxy que devuelve un ícono por nombre.

### Alacena: se sacó el avatar del encabezado
Quedó solo la campana de alertas. Al perfil se entra por su pestaña, y tener dos
accesos a lo mismo era ruido. `PantryHeader` perdió la prop `avatarUrl`.

### Rediseños de Figma aplicados (sesión del 18/08)
- ✅ `profile-settings-private` (`22:59`) — perfil editable real.
- ✅ `invite-member` (`22:9`) — alta de invitación + miembros + pendientes.
- ✅ Etiquetas de la bottom nav: "Pantry"→**Alacena**, "Recetas AI"→**Recetas**.
- ✅ `ScreenHeader` pasó a `components/ui` con el back en caja (32px, borde,
  chevron), como en los rediseños. Se propaga a alta/edición/receta/escanear.
- ℹ️ El botón de invitar (`UserPlus` en el header de perfil) **no está en ningún
  diseño**: lo agregué porque si no, a `invite-member` no se llega desde ningún
  lado. Si preferís otra entrada, se cambia.

---

## Publicación en Play Store — config de build ✅ (base)

**La IP de la LAN es un problema solo de desarrollo y desaparece al publicar.**
`EXPO_PUBLIC_API_URL` **no se lee en runtime**: Metro la reemplaza por su valor
literal al compilar, así que el `.aab` que sube a la tienda lleva la URL
hardcodeada en el bundle. En el celular del usuario no hay ningún `.env` que
ajustar. Hoy hay que cambiar la IP porque (a) Metro sirve el JS desde la compu y
(b) el backend corre en la compu; en producción no pasa ninguna de las dos.

- [x] **`mobile/eas.json`** con tres perfiles:
  - `development` — sin `env`: el día a día sigue siendo docker-compose + Expo Go,
    que ya inyecta `EXPO_PUBLIC_API_URL` desde `HOST_LAN_IP`.
  - `preview` — APK de distribución interna, para probar contra staging.
  - `production` — `app-bundle` (lo que pide Play Store) + `autoIncrement` del
    `versionCode` con `appVersionSource: "remote"`.
- [x] **`android.package` e `ios.bundleIdentifier`**: `com.luchoolopez.vesta`.
      ⚠️ **No se puede cambiar después de publicar.** Si querés otro, es ahora.
- [x] **`client.ts` ya no cae a `localhost` en silencio.** `resolveBaseUrl()`
      revienta al arrancar si, fuera de `__DEV__`, la variable falta, quedó con el
      placeholder de `eas.json`, o no es `https://`.

**Por qué revienta en vez de degradar:** un build de producción mal configurado no
se arregla sin volver a publicar, y el síntoma sería "todas las requests fallan"
en el teléfono de cada usuario — carísimo de diagnosticar. Falla al arrancar,
mientras lo probás vos.

**Por qué el chequeo de `https://`:** Android bloquea el tráfico sin cifrar desde
API 28. Con `http://` las requests fallan con un error de red genérico que parece
un bug de la app.

**Pendiente antes de poder publicar de verdad:**
- [x] ~~Deployar backend + MySQL en Railway~~ y reemplazar el placeholder en
      `eas.json` — ver "Backend + MySQL a Railway, se deja Render" arriba.
- [x] ~~Cambiar `JWT_SECRET` y `JWT_REFRESH_SECRET` de los valores de ejemplo~~
      — se generaron random para el Railway. (El `.env` local sigue con los de
      ejemplo a propósito, ahí no importa.)
- [ ] **Sistema de migraciones.** `sync({ alter: isDev })` no migra en producción:
      solo hace `CREATE TABLE IF NOT EXISTS`. Hace falta `umzug` o
      `sequelize-cli` (la tabla `_migrations` de `db/init-01.sql` parece pensada
      para eso pero está sin usar). El backfill de `list_id` está hecho a mano
      dentro de `syncModels()`.
- [ ] `CLIENT_URL=*` en CORS → restringir al dominio real.
- [ ] Cuenta de Google Play Developer (pago único de USD 25).

---

## Post-MVP (backlog priorizado)

1. **⭐ Escaneo de código de barras + Open Food Facts** — *killer feature*.
   Ojo: el botón de cámara ahora lo usa la lectura de recibos, así que el
   escaneo de barras necesita su propia entrada (¿desde "añadir producto"?).
   Escanear → autocompletar nombre/categoría/imagen/nutrición. Baja la fricción
   de carga de ~30s a ~3s. Backend: `barcode.service` + `GET /api/products/barcode/:code`
   con cache. Mobile: `expo-camera` + pantalla `escanear`.
2. **Hogar compartido (multi-usuario)** — ✅ backend + pantalla de invitación
   listos (código de 8 caracteres). Falta: envío por email, pantalla para
   ingresar el código, y decidir qué pasa con el hogar que se abandona.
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
