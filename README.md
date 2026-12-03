# 🥫 Vesta

App móvil para llevar el inventario de comida de tu casa como si fuera una agenda.
Sabés en todo momento qué tenés, cuánto te queda y qué te falta comprar cuando vas
al súper. Una lista de compras se va armando sola a medida que descontás productos,
y con **IA (Google Gemini)** te arma un plan de comidas semanal, te sugiere recetas
con lo que ya tenés y lee las fotos de tus recibos de compra.

Se usa como app nativa (Android / iOS) o desde el navegador del celular,
instalada en la pantalla de inicio (PWA).

> Mismo esqueleto de proyecto que **AR-restaurant-software**: monorepo con
> `backend/` (Express + TS + Sequelize + MySQL) y cliente aparte. Acá el cliente
> es una **app móvil (Expo / React Native)** en lugar de un frontend web.

---

## ✨ Funcionalidades

1. **Cuenta** — Registro con email y contraseña o **con Google**, recuperación de
   contraseña con código por mail y borrado de cuenta desde el perfil.
2. **Alacena (despensa)** — Stock de cada producto por ubicación (Heladera,
   Freezer, Almacén…), con mínimo y vencimiento. Editás cantidades a medida que consumís.
3. **Lista de compras inteligente** — Cuando un producto baja de su mínimo se
   sugiere solo. Varias listas por hogar; al comprar, repone el stock.
4. **Recibos con IA** — Le sacás una foto al ticket y Gemini carga los productos
   en la despensa (con confirmación antes de guardar).
5. **Plan de comidas con IA** — Cuestionario de dieta → plan semanal con
   calorías, pasos de cada comida, porciones, cambio de comidas y descuento del
   stock. Arma la lista de compras del plan.
6. **Recetas con IA** — Recetas posibles con lo que tenés en la despensa.
7. **Seguimiento de peso** — Registro y gráfico de evolución.
8. **Hogar compartido** — Invitás gente a tu hogar por código; todos ven la misma
   despensa y las mismas listas. Historial de movimientos y alertas
   (vencimientos, stock bajo).

---

## 🧱 Stack

| Capa | Tecnología |
|------|-----------|
| App móvil | React Native + Expo SDK 54 + TypeScript (nativa + web/PWA) |
| Navegación | Expo Router (file-based) |
| Data fetching | TanStack Query (React Query) |
| Backend | Node.js + Express + TypeScript (ESM) |
| ORM / BD | Sequelize + MySQL |
| Validación | Zod |
| Auth | JWT propio (access + refresh) + **Login con Google** (ID token verificado en el backend) |
| IA | **Google Gemini** (`@google/genai`), invocada **desde el backend** |
| Mail | Resend (códigos de recuperación de contraseña) |
| Productos | **Open Food Facts** (lookup por código de barras) |
| Tests | Vitest (backend), Jest + Testing Library (app) |
| Deploy | Backend en Railway, app con EAS (Play Store) y web estática (PWA) |

> La app **nunca** se conecta directo a MySQL ni tiene la API key de Gemini.
> Todo pasa por la API REST del backend.

---

## 🗂️ Estructura del repositorio (monorepo)

```
Vesta/
  README.md
  .env.example                  # variables de docker-compose
  docker-compose.yml            # MySQL + backend + app (Metro)
  db/
    init-01.sql                 # schema (CREATE TABLE) — fuente de verdad
  scripts/
    backup-mysql.sh             # dump de la base
  backend/                      # API REST (Node + Express + Sequelize)
    src/
      app.ts / server.ts
      config/                   # config, cors, database, rate limits
      models/                   # modelos Sequelize (+ index.ts con asociaciones y migraciones)
      controllers/              # una por entidad (*.controller.ts)
      services/                 # lógica de negocio (ai = Gemini, google = login con Google, mail…)
      routes/                   # routers Express (index.ts los monta bajo /api)
      middlewares/              # auth JWT, error, validateSchema
      validations/              # esquemas Zod por entidad
      utils/                    # app.error, jwt.handle, password.handle, fechas…
  mobile/                       # App Expo (ver mobile/README.md y skill vesta-mobile)
    src/
      app/                      # rutas (Expo Router): (auth)/, (tabs)/
      api/                      # cliente HTTP + una función por endpoint
      components/               # ui/ (sistema de diseño) + diet/, pantry/, …
      context/                  # AuthContext (sesión)
      hooks/                    # React Query sobre la API
      theme/                    # design tokens
      utils/                    # lógica pura con tests
  .agents/
    skills/
      vesta/                    # skill: producto + backend
      vesta-mobile/             # skill: app móvil + diseño
```

---

## 🚀 Puesta en marcha

### Requisitos
- **Docker Desktop** (corriendo)
- App **Expo Go** en tu celular — ⚠️ el proyecto está fijado a **Expo SDK 54**
  porque es el que soporta el Expo Go del App Store (ver `to_do.md`)
- Node.js 20+ solo si querés correr algo fuera de Docker

### Todo junto con Docker (recomendado)

```bash
cp .env.example .env
```

Editá `.env` y poné tu **IP de red local** en `HOST_LAN_IP` (con `ipconfig` →
"Dirección IPv4" del Wi-Fi). Después completá `backend/.env` con tus secretos
(`cp backend/.env.example backend/.env` y agregá tu `GEMINI_API_KEY`, y si lo
vas a usar, `GOOGLE_CLIENT_IDS` — ver [Login con Google](#-login-con-google)). Y arrancá:

```bash
docker compose up -d --build
```

Levanta los tres servicios:

| Servicio | Contenedor | Puerto |
|----------|-----------|--------|
| MySQL | `vesta-mysql` | 3306 |
| API | `vesta-backend` | 3000 |
| App (Metro/Expo) | `vesta-mobile` | 8081 |

Para ver el QR y escanearlo con Expo Go:

```bash
docker compose logs -f mobile
```

Otros comandos útiles:

```bash
docker compose logs -f backend
```
```bash
docker compose down
```

> **Por qué la app usa `HOST_LAN_IP` y no `backend`:** a diferencia de un
> frontend web (que corre en el navegador de la compu y puede hablar con
> `backend:3000` dentro de la red de Docker), acá la app corre en el **celular**,
> que está fuera de Docker. Por eso tanto la API como Metro se exponen por la IP
> de la compu en la LAN. Si cambiás de red Wi-Fi, actualizá `HOST_LAN_IP`.

### Sin Docker (alternativa)

Si el hot reload dentro del contenedor te da problemas (el file watching sobre
volúmenes de Windows puede fallar), corré la app nativa y dejá el resto en Docker:

```bash
docker compose up -d db backend
```
```bash
cd mobile && npx expo start
```

### Tests

```bash
cd backend && npm test
```
```bash
cd mobile && npm test
```

---

## 🔐 Login con Google

Es opcional: si no configurás los client IDs, el botón **"Continuar con Google"**
no aparece y todo lo demás funciona igual.

### Cómo funciona

1. La app abre la pantalla de Google con `expo-auth-session` (navegador del
   sistema en Android/iOS, popup en la web) y recibe un **ID token** firmado por Google.
2. Lo manda a `POST /api/auth/google`. El backend lo verifica con
   `google-auth-library` (firma, vencimiento, que el email esté verificado y que
   el token esté emitido para **nuestros** client IDs).
3. El backend responde con los mismos JWT de Vesta que el login por contraseña:
   - Si ya había una cuenta vinculada a ese Google, entra ahí (aunque haya cambiado el email).
   - Si había una cuenta **con el mismo email**, la vincula. Por seguridad, la
     contraseña de esa cuenta se anula y las sesiones abiertas se cierran: el
     registro por email no verifica el correo, así que alguien podría haberlo
     registrado antes que su dueño. Si querés volver a tener contraseña, usá
     **"¿Olvidaste tu contraseña?"** (el código llega al mail).
   - Si no había cuenta, la crea con su hogar (igual que el registro) y abre el
     cuestionario de dieta. Crear la cuenta así implica aceptar la política de
     privacidad (se avisa debajo del botón; en la pantalla de registro hay que
     tildar la casilla antes).
4. Las cuentas creadas con Google no tienen contraseña: para **borrar la cuenta**
   se confirma volviendo a elegir la misma cuenta de Google.

### Configuración (Google Cloud Console)

1. Creá (o elegí) un proyecto en <https://console.cloud.google.com/> y configurá la
   **pantalla de consentimiento de OAuth** (tipo *External*, scopes `openid`,
   `email`, `profile`). Mientras esté en modo *Testing*, solo pueden entrar las
   cuentas que agregues como *test users*.
2. En **APIs y servicios → Credenciales → Crear ID de cliente de OAuth**, creá uno por plataforma:

   | Tipo | Qué completar |
   |------|---------------|
   | **Aplicación web** | *Orígenes de JavaScript autorizados* y *URIs de redireccionamiento autorizados*: el origen de la web, exacto y sin barra final — `http://localhost:8081` en desarrollo y el dominio de la PWA en producción. |
   | **Android** | Package `com.luchoolopez.vesta` + huella **SHA-1** del certificado de firma (`eas credentials` para el build de EAS; para Play Store, la de *App signing* en Play Console — conviene cargar las dos). En *Configuración avanzada*, habilitá **"Esquema de URI personalizado"**: la app vuelve por `com.luchoolopez.vesta:/oauthredirect`. |
   | **iOS** | Bundle ID `com.luchoolopez.vesta`. |

3. Cargá los IDs:
   - **Backend** (`backend/.env` y variables de Railway): los tres, separados por coma.
     ```env
     GOOGLE_CLIENT_IDS=xxx-web.apps.googleusercontent.com,xxx-android.apps.googleusercontent.com,xxx-ios.apps.googleusercontent.com
     ```
   - **App** (`mobile/.env` en desarrollo y el `env` de cada perfil en
     `mobile/eas.json` para los builds). Como `EXPO_PUBLIC_API_URL`, se
     reemplazan **al compilar**: cambiarlos requiere un build nuevo.
     ```env
     EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=xxx-web.apps.googleusercontent.com
     EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID=xxx-android.apps.googleusercontent.com
     EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=xxx-ios.apps.googleusercontent.com
     ```

> ⚠️ **No funciona en Expo Go**: Google redirige al package de la app y Expo Go
> tiene otro, así que ahí el botón se oculta. Para probarlo usá la **versión web**
> (`npx expo start --web`) o un **development build**
> (`eas build --profile development`).

---

## 🗺️ Roadmap

- [x] **Fase 0** — Setup del monorepo (backend + mobile corriendo)
- [x] **Fase 1** — Auth (registro/login/refresh con JWT) + hogar
- [x] **Fase 2** — CRUD de inventario (despensa) + ubicaciones + paginación/búsqueda
- [x] **Fase 3** — Lista de compras + sugerencia automática por mínimo + historial
- [x] **Fase 4** — Recetas con IA (Gemini) + manejo de errores + rate limit
- [x] **Frontend** — Onboarding, auth, alacena, lista, recetas, perfil
- [x] **Hogar compartido** — Invitaciones por código, salir del hogar, historial de movimientos
- [x] **Recibos con IA** — Foto del ticket → productos a la despensa
- [x] **Cuenta** — Recuperar contraseña por mail, borrar cuenta, política de privacidad
- [x] **Plan de comidas con IA** — Dieta semanal, porciones, cambio de comidas, peso
- [x] **Login con Google**
- [ ] **Post-MVP** — Escaneo de código de barras, predicción de consumo, widget (ver `to_do.md`)

---

## 📐 Modelo de datos (resumen)

Detalle completo en `db/init-01.sql` y en el skill `vesta`.

- **households** — hogar: agrupa usuarios y toda la data (multi-usuario)
- **users** — cuentas (pertenecen a un hogar). `password_hash` es NULL en las
  cuentas de Google sin contraseña; `google_id` vincula la cuenta de Google
- **household_invitations** — invitaciones a un hogar (código, vencimiento)
- **password_reset_tokens** — códigos de recuperación (solo el hash)
- **locations** — ubicaciones de la despensa (Heladera, Freezer, Almacén…)
- **products** — catálogo del hogar (nombre, unidad, barcode, nutrición)
- **pantry_items** — stock del hogar (cantidad, mínimo, vencimiento)
- **shopping_lists** / **shopping_list_items** — listas e ítems por comprar (manual / auto)
- **consumption_logs** — historial de consumo (para predicción)
- **activity_logs** — movimientos del hogar (quién hizo qué)
- **recipes** — recetas generadas/guardadas
- **nutrition_profiles** / **meal_plans** / **meal_plan_meals** — dieta y plan semanal
- **weight_logs** — registros de peso
