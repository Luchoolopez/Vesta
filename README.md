# 🥫 Vesta

App móvil para llevar el inventario de comida de tu casa como si fuera una agenda.
Sabés en todo momento qué tenés, cuánto te queda y qué te falta comprar cuando vas
al súper. Una lista de compras se va armando sola a medida que descontás productos,
y una sección con **IA (Google Gemini)** te sugiere recetas usando lo que ya tenés anotado.

> Mismo esqueleto de proyecto que **AR-restaurant-software**: monorepo con
> `backend/` (Express + TS + Sequelize + MySQL) y cliente aparte. Acá el cliente
> es una **app móvil (Expo / React Native)** en lugar de un frontend web.

---

## ✨ Funcionalidades

1. **Inventario (despensa)** — Anotá el stock de cada producto (ej: 3 paquetes de
   yerba, 5 latas de tomate). Editás cantidades a medida que consumís.
2. **Lista de compras inteligente** — Cuando un producto baja de un mínimo que vos
   definís, se sugiere agregarlo solo a la lista. También podés agregar ítems a mano.
3. **Recetas con IA** — Le pasás a Gemini los productos que tenés y devuelve recetas
   posibles con esos ingredientes.

---

## 🧱 Stack

| Capa | Tecnología |
|------|-----------|
| App móvil | React Native + Expo + TypeScript |
| Navegación | Expo Router (file-based) |
| Data fetching | TanStack Query (React Query) |
| Backend | Node.js + Express + TypeScript (ESM) |
| ORM / BD | Sequelize + MySQL |
| Validación | Zod |
| Auth | JWT (access + refresh) |
| IA | **Google Gemini** (`@google/genai`), invocada **desde el backend** |
| Productos | **Open Food Facts** (lookup por código de barras) |
| Tests | Vitest (backend) |

> La app **nunca** se conecta directo a MySQL ni tiene la API key de Gemini.
> Todo pasa por la API REST del backend.

---

## 🗂️ Estructura del repositorio (monorepo)

```
Vesta/
  README.md
  .env.example
  .gitignore
  docker-compose.yml            # MySQL (+ opcional backend)
  db/
    init-01.sql                 # schema (CREATE TABLE)
    init-02-seed.sql            # datos de ejemplo
  backend/                      # API REST (Node + Express + Sequelize)
    src/
      app.ts / server.ts
      config/                   # config, cors, database
      models/                   # modelos Sequelize (+ index.ts con asociaciones)
      controllers/              # una por entidad (*.controller.ts)
      services/                 # lógica de negocio (incl. ai.service = Gemini)
      routes/                   # routers Express (index.ts los monta)
      middlewares/              # auth JWT, error, validateSchema
      validations/              # esquemas Zod por entidad
      utils/                    # app.error, jwt.handle, password.handle
  mobile/                       # App Expo (ver skill vesta-mobile)
    app/                        # rutas (Expo Router)
    src/
      api/                      # cliente HTTP + hooks React Query
      components/
      hooks/
      context/                  # auth
      theme/                    # design tokens
      types/
  .agents/
    skills/
      vesta/               # skill: producto + backend
      vesta-mobile/        # skill: app móvil + diseño
```

---

## 🚀 Puesta en marcha (se completa cuando exista el código)

### Requisitos
- Node.js 20+
- MySQL 8+ (local o vía `docker-compose`)
- App **Expo Go** en tu celular (Android/iOS) para probar

### Backend
```bash
cd backend
npm install
cp ../.env.example .env      # completá credenciales de MySQL y GEMINI_API_KEY
npm run dev                  # API en http://localhost:3000
```

### Mobile
```bash
cd mobile
npm install
npm start                    # escaneás el QR con Expo Go
```

---

## 🗺️ Roadmap

- [x] **Fase 0** — Setup del monorepo (backend + mobile corriendo) ✅
- [x] **Fase 1** — Auth (registro/login/refresh con JWT) + hogar ✅
- [x] **Fase 2** — CRUD de inventario (despensa) + categorías + paginación/búsqueda ✅
- [x] **Fase 3** — Lista de compras + sugerencia automática por mínimo + historial ✅
- [x] **Fase 4** — Recetas con IA (Gemini) + manejo de errores + rate limit ✅
- [ ] **Frontend (Expo)** — conectar la app móvil al backend (auth → inventario → lista → recetas)
- [ ] **Post-MVP** — Escaneo de barras, hogar compartido, predicción, widget (ver `to_do.md`)

---

## 📐 Modelo de datos (resumen)

Detalle completo en el skill `vesta`.

- **households** — hogar: agrupa usuarios y toda la data (multi-usuario)
- **users** — cuentas de usuario (pertenecen a un hogar)
- **categories** — categorías de productos (Almacén, Lácteos, Limpieza…)
- **products** — catálogo del hogar (nombre, unidad, barcode, nutrición)
- **pantry_items** — stock del hogar (cantidad, mínimo, vencimiento)
- **shopping_list_items** — ítems por comprar (manual / auto / predicción)
- **consumption_logs** — historial de consumo (para predicción)
- **recipes** — recetas generadas/guardadas
