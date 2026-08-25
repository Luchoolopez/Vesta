#!/usr/bin/env bash
#
# Backup de la base de Vesta.
#
# Uso:
#   ./scripts/backup-mysql.sh                 # backup local (contenedor docker)
#   ./scripts/backup-mysql.sh --remoto        # backup del MySQL de producción
#   ./scripts/backup-mysql.sh --restaurar ARCHIVO.sql.gz
#   ./scripts/backup-mysql.sh --remoto --ejecutar db/init-01.sql   # cargar schema
#
# Las credenciales salen de las variables de entorno o del .env de la raíz;
# nunca se pasan por la línea de comandos, porque ahí quedan a la vista de
# cualquiera que corra `ps` y en el historial del shell.

set -euo pipefail

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DESTINO="${BACKUP_DIR:-$RAIZ/backups}"
RETENER_DIAS="${BACKUP_RETENER_DIAS:-14}"
CONTENEDOR="${DB_CONTAINER:-vesta-mysql}"

# ---------------------------------------------------------------------------
# Configuración
# ---------------------------------------------------------------------------
if [[ -f "$RAIZ/.env" ]]; then
  # shellcheck disable=SC1091
  set -a; source "$RAIZ/.env"; set +a
fi

DB_NOMBRE="${MYSQL_DATABASE:-vesta}"
# Para respaldar se usa root: el usuario de la app no tiene permiso sobre todo
# el schema (mezclarlo con la contraseña de root daba "Access denied").
DB_USUARIO="root"
DB_PASS="${MYSQL_ROOT_PASSWORD:-rootpass}"

REMOTO=0
RESTAURAR=""
EJECUTAR=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --remoto)    REMOTO=1; shift ;;
    --restaurar) RESTAURAR="${2:-}"; shift 2 ;;
    --ejecutar)  EJECUTAR="${2:-}"; shift 2 ;;
    -h|--help)   sed -n '2,15p' "$0" | sed 's/^# \?//'; exit 0 ;;
    *)           echo "Opción desconocida: $1" >&2; exit 1 ;;
  esac
done

# En remoto se usan las variables del proveedor (Railway, PlanetScale, etc.).
if [[ $REMOTO -eq 1 ]]; then
  : "${DB_HOST:?falta DB_HOST para el backup remoto}"
  DB_NOMBRE="${DB_NAME:-$DB_NOMBRE}"
  DB_USUARIO="${DB_USER:?falta DB_USER}"
  DB_PASS="${DB_PASSWORD:?falta DB_PASSWORD}"
fi

# `mysql`/`mysqldump` leen la contraseña de esta variable: así no aparece en
# `ps` ni queda en el historial.
export MYSQL_PWD="$DB_PASS"

# ---------------------------------------------------------------------------
# Ejecutar un .sql suelto (sin gzip) — para cargar db/init-01.sql en una base
# nueva (Railway, etc. no lo corren solos como el docker-entrypoint local) o
# para aplicar un ALTER manual puntual.
# ---------------------------------------------------------------------------
if [[ -n "$EJECUTAR" ]]; then
  [[ -f "$EJECUTAR" ]] || { echo "No existe el archivo: $EJECUTAR" >&2; exit 1; }

  echo "▶️  Corriendo $EJECUTAR contra '$DB_NOMBRE'…"
  if [[ $REMOTO -eq 1 ]]; then
    mysql -h "$DB_HOST" -P "${DB_PORT:-3306}" -u "$DB_USUARIO" "$DB_NOMBRE" < "$EJECUTAR"
  else
    docker exec -i -e MYSQL_PWD="$DB_PASS" "$CONTENEDOR" \
      mysql -u "$DB_USUARIO" "$DB_NOMBRE" < "$EJECUTAR"
  fi

  echo "✅ $EJECUTAR aplicado a '$DB_NOMBRE'"
  exit 0
fi

# ---------------------------------------------------------------------------
# Restaurar
# ---------------------------------------------------------------------------
if [[ -n "$RESTAURAR" ]]; then
  [[ -f "$RESTAURAR" ]] || { echo "No existe el archivo: $RESTAURAR" >&2; exit 1; }

  echo "⚠️  Esto PISA la base '$DB_NOMBRE' con el contenido de $RESTAURAR"
  read -r -p "Escribí el nombre de la base para confirmar: " confirmacion
  [[ "$confirmacion" == "$DB_NOMBRE" ]] || { echo "Cancelado."; exit 1; }

  if [[ $REMOTO -eq 1 ]]; then
    gunzip -c "$RESTAURAR" | mysql -h "$DB_HOST" -u "$DB_USUARIO" "$DB_NOMBRE"
  else
    gunzip -c "$RESTAURAR" | docker exec -i -e MYSQL_PWD="$DB_PASS" "$CONTENEDOR" \
      mysql -u "$DB_USUARIO" "$DB_NOMBRE"
  fi

  echo "✅ Base restaurada desde $RESTAURAR"
  exit 0
fi

# ---------------------------------------------------------------------------
# Respaldar
# ---------------------------------------------------------------------------
mkdir -p "$DESTINO"
ARCHIVO="$DESTINO/vesta-$(date +%Y%m%d-%H%M%S).sql.gz"

# --single-transaction: dump consistente sin bloquear escrituras (InnoDB).
# --routines --triggers: que no queden afuera si algún día se agregan.
OPCIONES=(--single-transaction --routines --triggers --default-character-set=utf8mb4)

echo "📦 Respaldando '$DB_NOMBRE'…"

# El `if !` es a propósito: con `set -e` a secas, un fallo del dump corta el
# script antes de los chequeos de abajo y deja un archivo trunco que parece un
# backup válido. Así el error se atrapa y el archivo se borra.
if [[ $REMOTO -eq 1 ]]; then
  if ! mysqldump -h "$DB_HOST" -u "$DB_USUARIO" "${OPCIONES[@]}" "$DB_NOMBRE" | gzip > "$ARCHIVO"; then
    echo "❌ Falló el dump remoto. Se borra el archivo incompleto." >&2
    rm -f "$ARCHIVO"
    exit 1
  fi
else
  # MYSQL_PWD va como variable de entorno del contenedor y no como `-p`: con
  # `-p` la contraseña queda visible en `ps` para cualquiera en la máquina.
  if ! docker exec -e MYSQL_PWD="$DB_PASS" "$CONTENEDOR" \
      mysqldump -u "$DB_USUARIO" "${OPCIONES[@]}" "$DB_NOMBRE" | gzip > "$ARCHIVO"; then
    echo "❌ Falló el dump. ¿Está corriendo el contenedor '$CONTENEDOR'?" >&2
    rm -f "$ARCHIVO"
    exit 1
  fi
fi

# Un dump vacío es peor que no tener backup: da la sensación de estar cubierto.
TAMANIO=$(wc -c < "$ARCHIVO")
if [[ "$TAMANIO" -lt 1000 ]]; then
  echo "❌ El backup salió de $TAMANIO bytes: algo falló. Se borra." >&2
  rm -f "$ARCHIVO"
  exit 1
fi

if ! gunzip -t "$ARCHIVO" 2>/dev/null; then
  echo "❌ El archivo comprimido está corrupto. Se borra." >&2
  rm -f "$ARCHIVO"
  exit 1
fi

echo "✅ $ARCHIVO ($(du -h "$ARCHIVO" | cut -f1))"

# ---------------------------------------------------------------------------
# Limpieza de backups viejos
# ---------------------------------------------------------------------------
BORRADOS=$(find "$DESTINO" -name 'vesta-*.sql.gz' -mtime "+$RETENER_DIAS" -print -delete | wc -l)
[[ "$BORRADOS" -gt 0 ]] && echo "🧹 $BORRADOS backup(s) de más de $RETENER_DIAS días borrados"

exit 0
