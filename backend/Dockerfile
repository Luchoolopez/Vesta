# ---- build: compila TS a JS ----
FROM node:22-alpine AS build
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# ---- producción: solo el JS compilado + deps de runtime ----
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --omit=dev

COPY --from=build /app/dist ./dist

# No correr como root dentro del contenedor.
USER node

EXPOSE 3000
CMD ["node", "dist/server.js"]
