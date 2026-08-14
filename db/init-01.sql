-- ============================================================
-- MiDespensa — schema inicial
-- Fase 0: placeholder. El schema completo (households, users,
-- categories, products, pantry_items, shopping_list_items,
-- consumption_logs, recipes) se agrega en la Fase 1/2.
--
-- Este archivo lo ejecuta MySQL automáticamente al crear el
-- contenedor por primera vez (docker-entrypoint-initdb.d).
-- ============================================================

-- La base y el usuario los crea docker-compose vía variables de entorno.
-- Nos aseguramos de usarla:
-- (MYSQL_DATABASE ya la crea; este USE es defensivo)

-- Placeholder para verificar que la inicialización corre.
CREATE TABLE IF NOT EXISTS _migrations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO _migrations (name) VALUES ('init-01-fase0');
