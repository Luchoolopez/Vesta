---
name: midespensa-mobile
description: Estructura y diseño de la app móvil (Expo + React Native + TS) de MiDespensa. Navegación con Expo Router, cliente API con React Query, pantallas de despensa/lista/recetas y design tokens. Complementa al skill midespensa.
metadata:
  type: project
---

# SKILL.mobile — App móvil & diseño

Documento de la app móvil de MiDespensa. Complementa al skill `midespensa`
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
  2. **Lista** — la lista de compras. Ítems con checkbox; los auto-sugeridos
     marcados con un ícono distinto de los manuales. Pensada para el súper.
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

- **Expo** (managed workflow) + **React Native** + **TypeScript**.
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

```
mobile/
  app.json / app.config.ts        # config Expo (nombre, íconos, env pública)
  package.json
  tsconfig.json
  app/                            # RUTAS (Expo Router)
    _layout.tsx                   # root layout (providers: QueryClient, Auth)
    index.tsx                     # redirige según sesión
    (auth)/
      login.tsx
      register.tsx
    (tabs)/
      _layout.tsx                 # bottom tabs (Despensa/Lista/Recetas/Perfil)
      despensa.tsx
      lista.tsx
      recetas.tsx
      perfil.tsx
    producto/[id].tsx             # detalle/edición de producto
    escanear.tsx                  # cámara + escaneo de código de barras
  src/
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
      shopping/                   # ShoppingItem...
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

## 4. Design tokens (`src/theme/tokens.ts`)

```
Colores
  brand        #22C55E   (verde "fresco", acento principal)
  brandFg      #FFFFFF   (texto sobre brand)
  bg           #FFFFFF
  surface      #F8FAFC   (cards / fondos suaves)
  text         #0F172A
  muted        #64748B
  danger       #EF4444   (bajo mínimo / vencido)
  warning      #F59E0B   (por vencer)
Tipografía
  font: system / Inter
  tamaños: 12 / 14 / 16 / 20 / 28
Radios
  sm 8 · md 12 · lg 20 (cards)
Spacing
  escala de 4 (4, 8, 12, 16, 24, 32)
```

Definir en un solo lugar y consumir desde ahí (o mapear a `tailwind.config` si se
usa NativeWind). Soportar dark mode a futuro con las mismas keys.

---

## 5. Pantallas ↔ endpoints

| Pantalla | Endpoints que consume |
|----------|----------------------|
| Login / Register | `POST /api/auth/login`, `/register`, `/refresh` |
| Despensa | `GET /api/pantry?search=&page=`, `POST /api/pantry`, `PATCH /api/pantry/:id`, `GET /api/categories` |
| Escanear | `GET /api/products/barcode/:code` (autocompleta el alta) |
| Lista | `GET /api/shopping`, `POST /api/shopping`, `PATCH /api/shopping/:id`, `DELETE /api/shopping/:id` |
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
