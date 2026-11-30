# Vesta — app (Expo / React Native)

Cliente de Vesta: plan de comidas semanal con IA, conectado con la despensa
(Alacena) y la lista de compras del hogar. Se usa como app nativa o desde el
navegador del celular, instalada en la pantalla de inicio (PWA).

El detalle de arquitectura, diseño y convenciones está en el skill
`.agents/skills/vesta-mobile`; el backend y el modelo de datos, en
`.agents/skills/vesta`.

## Desarrollo

```bash
npm install
npx expo start          # Expo Go / emulador
npx expo start --web    # versión web
```

`EXPO_PUBLIC_API_URL` apunta al backend (en desarrollo, `docker-compose` la arma
con `HOST_LAN_IP`). Se reemplaza al compilar, no en runtime: ver `src/api/client.ts`.

## Scripts

| Comando | Qué hace |
|---|---|
| `npm test` | Tests (Jest + Testing Library) |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Chequeo de tipos |
| `npx expo export -p web` | Build web estático (para publicar como PWA) |

## Estructura

```
src/
  app/          rutas (Expo Router). (tabs)/index = Comidas, que es el inicio
  api/          cliente HTTP y una función por endpoint
  hooks/        React Query sobre la API
  components/   ui/ (sistema de diseño) + diet/, pantry/, shopping/, recipes/
  theme/        tokens de diseño (colores, tipografía, espaciado)
  utils/        lógica pura con tests (fechas, dieta, PWA)
```
