---
name: vesta-mobile
description: Estructura y diseño de la app móvil (Expo + React Native + TS) de Vesta. Navegación con Expo Router, cliente API con React Query, pantallas de despensa/lista/recetas y design tokens. Complementa al skill vesta.
metadata:
  type: project
---

# SKILL.mobile — App móvil & diseño

Documento de la app móvil de Vesta. Complementa al skill `vesta`
(producto + backend). Ocupa el lugar que en AR-restaurante ocupaba el frontend
web (`ar-restaurant-menu-design`), pero acá el cliente es **nativo con Expo**,
no una web con Vite.

El backend es una **API REST separada y autenticada** (JWT). La app guarda el
token y lo manda en cada request. Se prueba con **Expo Go** en un celular real
(Android/iOS) apuntando a la **IP LAN** del backend.

---

## 1. Experiencia de usuario (mobile-first, obvio: es una app)

Pensada para uso rápido y con una mano, tanto en casa (cargar/descontar) como en
el súper (mirar la lista).

- **Tabs inferiores** (bottom tabs), 4 secciones:
  1. **Despensa** — el inventario. Lista por categorías, con `+ / −` para ajustar
     stock rápido y badge cuando un producto está bajo el mínimo.
  2. **Lista** — **acordeón de listas**: el hogar tiene varias ("Compras
     Semanales", "Asado del Domingo") y cada una se pliega/despliega en la misma
     pantalla. Arriba, fija, la tarjeta de **Sugerencias** (por vencer o bajo el
     mínimo): sus ítems no se tildan, se **pasan a una lista** con `+`. Pensada
     para el súper.
  3. **Recetas** — botón "¿Qué cocino?" que llama a la IA con el stock actual +
     recetas guardadas.
  4. **Perfil** — cuenta, logout, ajustes.
- **Alta rápida de producto**: FAB (botón flotante `+`) → sheet con dos caminos:
  1. **Escanear código de barras** (*killer feature*): abre la cámara, lee el
     código, consulta `GET /api/products/barcode/:code` y **autocompleta** nombre,
     categoría, imagen y nutrición desde Open Food Facts. De 30s a 3s.
  2. **Carga manual**: nombre, categoría, unidad, cantidad y mínimo.
- **Buscador**: barra de búsqueda sticky en Despensa y en el catálogo, que pega a
  `GET /api/pantry?search=` / `GET /api/products?search=` (con debounce). Clave
  contra la fricción cuando hay muchos productos. Listados **paginados** (scroll
  infinito con `useInfiniteQuery`).
- **Descuento con un toque**: en la card de despensa, `−` descuenta 1; si llega al
  mínimo, aparece toast "Agregado a la lista de compras".
- **Estados vacíos claros**: primera vez sin productos → CTA para cargar el primero.
- **Estética**: limpia, mucho espacio en blanco, colores de comida/frescura
  (verde como acento), tipografía sans-serif, cards redondeadas, sombras suaves.

---

## 2. Stack de la app

- **Expo SDK 54** (fijado a propósito) + **React Native 0.81** + **TypeScript**.
  > ⚠️ **No actualizar el SDK a la ligera.** Expo dejó de publicar Expo Go en el
  > App Store: la versión de la tienda soporta **SDK 54**. Con SDK 55+ en iPhone
  > hay que pasar por `eas go` o un development build, y ambos exigen **Apple
  > Developer Program (USD 99/año)**. Subir de SDK recién cuando se pague eso.
  > Ref: https://expo.dev/changelog/expo-go-and-app-store-may-2026
- **Expo Router** (navegación file-based, parecido a Next.js → cómodo si venís de
  web). Tabs con el layout `(tabs)`.
- **TanStack Query (React Query)** para todo el data-fetching contra la API
  (cache, refetch, estados loading/error listos).
- **Cliente HTTP**: `fetch` envuelto o **axios**, con interceptor que agrega el
  `Authorization: Bearer <token>` y maneja el refresh.
- **Estado de auth**: React Context (`AuthContext`) + `expo-secure-store` para
  guardar los tokens de forma segura.
- **Formularios**: `react-hook-form` + Zod (mismos schemas de dominio que el back).
- **UI**: NativeWind (Tailwind en RN) **o** React Native Paper. Elegir uno y ser
  consistente. Íconos: `lucide-react-native` o `@expo/vector-icons`.
- **Cámara / barras**: `expo-camera` (con `CameraView` + `barcodeScannerSettings`)
  para el escaneo de productos.
- **Widget (post-MVP)**: `expo-widgets` o módulo nativo — top 3-5 productos
  urgentes de la lista de compras en la home del celular.

---

## 3. Estructura de carpetas (`mobile/`)

**Alias:** `@/*` → `./src/*` (definido en `tsconfig.json`). `assets/` queda en la
raíz del proyecto (lo referencia `app.json`), NO dentro de `src/`.

> ⚠️ **Ruteo:** los grupos `(auth)` / `(tabs)` **no agregan segmento**, así que
> `app/index.tsx` y `app/(tabs)/index.tsx` colisionan (los dos son `"/"`) y la
> pantalla queda a medio montar sin tirar error. Por eso **no hay** `app/index.tsx`:
> el gate de sesión vive en `app/_layout.tsx` (`useSegments()` + `router.replace`)
> y el onboarding tiene ruta propia `/onboarding`. Las screens condicionales
> (`{user ? <Stack.Screen/> : ...}`) no disparan la navegación por sí solas.

```
mobile/
  app.json                        # config Expo (nombre Vesta, íconos, plugins)
  package.json
  tsconfig.json                   # alias @/* → ./src/*
  assets/                         # imágenes/íconos de la app (fuera de src/)
  src/
    app/                          # RUTAS (Expo Router)
      _layout.tsx                 # root layout: carga de fuentes + providers
      index.tsx                   # redirige según sesión
      (auth)/
        login.tsx
        register.tsx
      (tabs)/
        _layout.tsx               # bottom tabs (Comidas/Alacena/[cámara]/Lista/Perfil)
        despensa.tsx
        lista.tsx
        index.tsx                 # Comidas (inicio): Mi semana (dieta) + Con lo que tengo (recetas IA)
        alacena.tsx               # stock por ubicación
        ayuda.tsx                 # "Cómo funciona" (desde Perfil)
        comida.tsx                # detalle de una comida del plan
        perfil.tsx
      producto/[id].tsx           # detalle/edición de producto
      escanear.tsx                # cámara + escaneo de código de barras
    api/
      client.ts                   # instancia axios/fetch + interceptor JWT
      auth.api.ts                 # login, register, refresh
      pantry.api.ts               # stock
      product.api.ts              # catálogo + búsqueda + barcode lookup
      shopping.api.ts             # lista
      recipes.api.ts              # recetas IA
      queryKeys.ts                # keys centralizadas de React Query
    hooks/
      usePantry.ts                # useInfiniteQuery/useMutation sobre pantry.api
      useProducts.ts              # búsqueda + paginación
      useBarcode.ts               # lookup por código escaneado
      useShopping.ts
      useRecipes.ts
    components/
      ui/                         # Button, Card, Input, SearchBar, Sheet, Badge...
      pantry/                     # PantryCard, QuantityStepper...
      shopping/                   # ShoppingListCard, SuggestionsCard, PickListSheet...
    context/
      AuthContext.tsx             # token en secure-store, user actual
    theme/
      tokens.ts                   # colores, spacing, tipografía
    types/
      index.ts                    # tipos compartidos (Product, PantryItem...)
    utils/
```

> Regla: **la carpeta `app/` es solo ruteo y composición**; la lógica de datos vive
> en `src/hooks` + `src/api`, y la UI reusable en `src/components`. Igual criterio
> que el frontend de AR-restaurante (pages finas, lógica en hooks/services).

---

## 4. Design tokens (`src/theme/tokens.ts`) — extraídos de Figma

**Fuente de verdad:** archivo de Figma `K7eRdKLidqWUAr8hiUvmlC` ("Vesta").
Los valores de abajo salieron de `get_design_context`, no son inventados.
Ningún componente debe hardcodear colores/tamaños: todo sale de `@/theme`.

```
Colores
  bg           #f9fafb   fondo de pantalla
  surface      #ffffff   tarjetas, inputs, nav
  surfaceMuted #f9fafb   cajita de ícono, badge
  brand        #556e5d   verde salvia (botones, FAB, tab activo, links)
  brandSoft    #edf2ee   fondo de ilustración decorativa
  brandBorder  #d1ddd6   borde de campos de formulario
  accent       #e37d64   terracota (ilustración, errores)
  text         #111827   texto principal
  textMuted    #4b5563   secundario (saludo, badges)
  textSubtle   #9ca3af   placeholders, tabs inactivos
  border       #e9ecef   borde neutro (tarjetas, chips, nav)
  avatarBg     #e2e8f0

Tipografía  (RN: se nombra el archivo exacto, NO se usa fontWeight)
  display  Philosopher_700Bold   wordmark "vesta" (64)
  heading  Outfit_400/600/700    títulos, formularios, botones
  body     Inter_400/600/700     texto de interfaz (chips, badges, tabs)
  tamaños: 11 tab · 12 badge · 13 chip · 14 sm · 15 base · 16 md · 24 title · 64 wordmark

Radios      6 · 8 · 10 · 14 (input/card) · 16 (botón) · 20 · 28 (fab) · 32 · 999 (pill)
Spacing     2 4 6 8 10 12 14 16 20 · 24 (padding de pantalla) · 32
Alturas     searchBar 44 · input 52 · button 56 · bottomNav 72 · avatar/fab 40/56
Íconos      16 chip · 18 tarjeta/buscador · 20 ojo/nav · 24 FAB
Sombras     fab    0 8 8 rgba(85,110,93,0.25)
            button 0 8 8 rgba(85,110,93,0.13)
```

**Estilado:** StyleSheet de React Native + tokens (NO Tailwind/NativeWind — el
propio Figma MCP advierte de no instalar Tailwind, y el template ya usa
StyleSheet). Dark mode a futuro con las mismas keys.

## 4b. Componentes base (`src/components/ui/`)

Ya implementados y verificados contra el diseño:

| Componente | Qué es |
|-----------|--------|
| `Text` | tipografía con variants: wordmark, title, subtitle, label, body, caption, chip, badge, tab |
| `Button` | CTA primario (brand, h56, r16, sombra), secondary, ghost; estados loading/disabled |
| `Input` | label + campo h52 r14 borde sage; `secureToggle` para el ojito; estado error |
| `SearchBar` | buscador h44 r14 con lupa |
| `Card` | tarjeta blanca r14 p14, opcionalmente táctil |
| `Chip` | píldora de filtro con ícono, estado seleccionado |
| `Badge` | píldora informativa ("12 productos") |
| `IconBox` | cuadrado 32 r10 que enmarca el ícono de ubicación |
| `Fab` | botón flotante verde con `+` |
| `LocationIcon` | mapea `location.icono` del backend → ícono Lucide |
| `Screen` | contenedor con safe area y fondo de app |
| `FormScreen` | pantalla de formulario con **manejo suave del teclado** |
| `Field` | campo de formularios de la app (h48, r12, borde neutro, label Inter 13) |
| `Stepper` | −/+ dentro del marco de `Field`; `compact` para la versión de 28 |
| `Select` | desplegable que expande las opciones debajo del campo |
| `BottomSheet` | hoja inferior con fondo atenuado y manija |
| `ConfirmDialog` | tarjeta de confirmación centrada; `destructive` la pinta en rojo |
| `EmptyState` | estado vacío de pantalla: ilustración 110 con tinte, título, bajada y CTA opcional |

**Capas (`BottomSheet`, `ConfirmDialog`):** se dibujan como `View` absolutos, no
con el `Modal` de React Native. Van como **hijas directas de `Screen`** — dentro
de un ScrollView el scroll las recorta.

**Ojo: el diseño tiene DOS estilos de campo.** Auth (login/registro) usa
`Input`: h52, r14, borde sage `#d1ddd6`, label Outfit 14. El resto de la app usa
`Field`: h48, r12, borde neutro `#e9ecef`, label Inter 13 `#4b5563`. No mezclarlos.

**Teclado:** usar `FormScreen` en cualquier pantalla con inputs. Resuelve dos
cosas que hay que tener juntas:

1. **Transición fluida** — `automaticallyAdjustKeyboardInsets` del ScrollView
   anima los *insets* con la curva nativa del teclado, sin recalcular el layout.
   **No** usar `KeyboardAvoidingView`: empuja cambiando el padding, lo que
   reacomoda el layout y se ve un salto brusco (peor con `space-between`).
2. **Campo enfocado visible** — los insets por sí solos no scrollean, así que el
   teclado terminaba tapando los inputs. Cada `Input` avisa por el contexto
   `keyboard-scroll` cuando toma foco y `FormScreen` scrollea lo justo si hace
   falta. **Las dos piezas van juntas**: con una sola, la UX queda peor.

Suma `keyboardDismissMode="interactive"` (cerrar arrastrando). En Android
alcanza con el `adjustResize` del sistema.

> Se evaluó `react-native-keyboard-controller` (lo recomienda Expo para casos
> complejos) pero **no viene en Expo Go**, y necesitaríamos un development build
> (USD 99/año en iPhone). Para estos formularios la solución nativa alcanza.

**Íconos:** `lucide-react-native`. El diseño está hecho con el set de Lucide, así
que los nombres mapean 1:1 (`refrigerator`, `shelving-unit`, `snowflake`, `leaf`,
`circle-x`, `box`, `plus`, `search`, `eye`). Usar el glifo que indica el diseño.

**Fuentes:** se cargan con `useFonts` en `src/app/_layout.tsx` desde
`@expo-google-fonts/{inter,outfit,philosopher}`.

---

## 5. Pantallas ↔ endpoints

| Pantalla | Endpoints que consume |
|----------|----------------------|
| Login / Register | `POST /api/auth/login`, `/register`, `/refresh` |
| Despensa | `GET /api/pantry?search=&page=`, `POST /api/pantry`, `PATCH /api/pantry/:id`, `GET /api/categories` |
| Escanear | `GET /api/products/barcode/:code` (autocompleta el alta) |
| Lista | `GET /api/shopping/lists`, `GET /api/shopping/suggestions`, `POST /api/shopping/lists`, `POST /api/shopping/lists/:id/items`, `POST /api/shopping/lists/:id/suggestions`, `PATCH /api/shopping/items/:id` |
| Recetas | `POST /api/recipes/suggest`, `GET /api/recipes` |
| Perfil / Hogar | `GET /api/household`, `POST /api/household/invite`, `/join` |

---

## 6. Conexión al backend en desarrollo

- La app corre en el celular (Expo Go), así que **`localhost` NO sirve**: apuntar
  a la **IP LAN** de tu compu.
- Definir `EXPO_PUBLIC_API_URL=http://192.168.0.10:3000/api` (ajustar la IP) en la
  config de Expo; `client.ts` la lee de `process.env.EXPO_PUBLIC_API_URL`.
- El backend debe permitir esa IP por CORS (`config/cors.ts`).

---

## 7. Cosas a tener en cuenta

- **Tokens seguros**: usar `expo-secure-store`, nunca `AsyncStorage` para el JWT.
- **Offline (a futuro)**: React Query cachea, pero para edición offline real haría
  falta persistencia local (SQLite / WatermelonDB). No es MVP.
- **Push (a futuro)**: `expo-notifications` para avisar vencimientos o
  recordatorios de compra.
- **Escaneo de código de barras (a futuro)**: `expo-camera` / `expo-barcode-scanner`
  para cargar productos más rápido.
- **iOS build**: para publicar en App Store se necesita Mac o EAS Build (Expo); en
  desarrollo alcanza con Expo Go en cualquier iPhone.
