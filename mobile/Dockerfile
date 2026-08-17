FROM node:22

WORKDIR /app

# Copiar archivos de dependencias primero (mejor cache)
COPY package*.json ./

# Instalar dependencias
RUN npm install

# Copiar el resto del código
COPY . .

# 8081 = Metro / dev server de Expo (el celular se conecta acá)
EXPOSE 8081

# Expo en modo dev escuchando en la LAN. REACT_NATIVE_PACKAGER_HOSTNAME
# (lo inyecta docker-compose) hace que el QR apunte a la IP de la compu y no
# a la IP interna del contenedor, que el celular no puede alcanzar.
CMD ["npx", "expo", "start", "--host", "lan"]
