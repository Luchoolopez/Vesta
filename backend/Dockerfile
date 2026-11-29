# ---- deps: todas las dependencias (incluye dev) ----
FROM node:22-alpine AS deps
WORKDIR /app

COPY package*.json ./
RUN npm ci

# ---- dev: lo usa docker-compose (`target: dev`) ----
# El código entra por bind mount y el comando (`npm install && tsx watch`) lo
# pone el compose. Corre como root a propósito: el usuario `node` no puede
# escribir en el bind mount ni en el volumen anónimo de node_modules.
FROM deps AS dev
EXPOSE 3000

# ---- build: compila TS a JS ----
FROM deps AS build
COPY . .
RUN npm run build

# ---- producción: solo el JS compilado + deps de runtime ----
# Tiene que seguir siendo la ÚLTIMA etapa: Railway (railway.json) buildea sin
# target, o sea la etapa final.
FROM node:22-alpine AS prod
WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --omit=dev

COPY --from=build /app/dist ./dist

# No correr como root dentro del contenedor.
USER node

EXPOSE 3000
CMD ["node", "dist/server.js"]
