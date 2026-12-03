-- ============================================================
-- Vesta — schema completo
--
-- Este archivo es la FUENTE DE VERDAD del schema. Lo ejecuta MySQL
-- automáticamente la primera vez que se crea el contenedor
-- (docker-entrypoint-initdb.d) y es lo que hay que correr a mano en
-- producción antes de levantar el backend.
--
-- Por qué está escrito a mano y no lo genera Sequelize:
-- `sequelize.sync({ alter: true })` recreaba los índices en cada arranque
-- sin borrar los anteriores. Antes de escribir esto, `users` había
-- acumulado 34 índices y `household_invitations` 21 (con 19 UNIQUE
-- duplicados sobre `codigo`). MySQL admite 64 por tabla: en producción
-- eso se rompe solo después de un tiempo.
--
-- Si se agrega o cambia una columna: actualizar el modelo Y este archivo.
-- ============================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ------------------------------------------------------------
-- Hogares
-- Todo cuelga de acá: es la unidad que comparte despensa.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS households (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre      VARCHAR(120) NOT NULL,
  created_at  DATETIME NULL,
  updated_at  DATETIME NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ------------------------------------------------------------
-- Usuarios
-- `password_hash` guarda bcrypt, nunca la contraseña.
-- `politica_aceptada_en` es fecha y no booleano: si la política cambia,
-- hace falta saber qué versión aceptó cada persona.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id                    INT UNSIGNED NOT NULL AUTO_INCREMENT,
  household_id          INT UNSIGNED NOT NULL,
  email                 VARCHAR(180) NOT NULL,
  -- NULL en cuentas creadas con Google que nunca definieron contraseña.
  password_hash         VARCHAR(255) NULL,
  -- `sub` de la cuenta de Google vinculada (login con Google).
  google_id             VARCHAR(64)  NULL,
  nombre                VARCHAR(120) NOT NULL,
  apellido              VARCHAR(120) NULL,
  telefono              VARCHAR(40)  NULL,
  avatar_url            VARCHAR(500) NULL,
  politica_aceptada_en  DATETIME NULL,
  -- Hogar al que vuelve si sale del hogar actual. Se llena al aceptar una
  -- invitación; sin esto, salir dejaba a la persona con la despensa vacía.
  household_origen_id   INT UNSIGNED NULL,
  rol_hogar             ENUM('owner','member') NOT NULL DEFAULT 'member',
  refresh_token         TEXT NULL,
  created_at            DATETIME NULL,
  updated_at            DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uniq_users_email (email),
  UNIQUE KEY uniq_users_google_id (google_id),
  KEY idx_users_household (household_id),
  KEY idx_users_household_origen (household_origen_id),
  CONSTRAINT fk_users_household FOREIGN KEY (household_id)
    REFERENCES households (id) ON DELETE CASCADE ON UPDATE CASCADE,
  -- Si el hogar de origen desaparece, se pierde el "volver": no se borra a nadie.
  CONSTRAINT fk_users_household_origen FOREIGN KEY (household_origen_id)
    REFERENCES households (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ------------------------------------------------------------
-- Ubicaciones (heladera, alacena, freezer…)
-- `orden` define cómo se listan en la app.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS locations (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  household_id INT UNSIGNED NOT NULL,
  nombre       VARCHAR(80) NOT NULL,
  icono        VARCHAR(20) NOT NULL DEFAULT 'other',
  orden        INT NOT NULL DEFAULT 0,
  created_at   DATETIME NULL,
  updated_at   DATETIME NULL,
  PRIMARY KEY (id),
  KEY idx_locations_household (household_id),
  CONSTRAINT fk_locations_household FOREIGN KEY (household_id)
    REFERENCES households (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ------------------------------------------------------------
-- Catálogo de productos del hogar
-- Si se borra la ubicación el producto NO se borra: queda sin ubicar.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS products (
  id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
  household_id     INT UNSIGNED NOT NULL,
  location_id      INT UNSIGNED NULL,
  nombre           VARCHAR(120) NOT NULL,
  unidad           VARCHAR(20) NOT NULL DEFAULT 'unidad',
  barcode          VARCHAR(64) NULL,
  imagen_url       VARCHAR(500) NULL,
  info_nutricional JSON NULL,
  created_at       DATETIME NULL,
  updated_at       DATETIME NULL,
  PRIMARY KEY (id),
  -- Un código de barras no se puede repetir dentro del mismo hogar.
  UNIQUE KEY uniq_product_barcode_household (household_id, barcode),
  KEY idx_products_location (location_id),
  CONSTRAINT fk_products_household FOREIGN KEY (household_id)
    REFERENCES households (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_products_location FOREIGN KEY (location_id)
    REFERENCES locations (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ------------------------------------------------------------
-- Despensa: cuánto hay de cada producto
-- Un producto entra una sola vez por hogar (de ahí el UNIQUE).
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS pantry_items (
  id                 INT UNSIGNED NOT NULL AUTO_INCREMENT,
  household_id       INT UNSIGNED NOT NULL,
  product_id         INT UNSIGNED NOT NULL,
  cantidad           DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  cantidad_minima    DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  fecha_vencimiento  DATE NULL,
  created_at         DATETIME NULL,
  updated_at         DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uniq_pantry_product_household (household_id, product_id),
  KEY idx_pantry_product (product_id),
  CONSTRAINT fk_pantry_household FOREIGN KEY (household_id)
    REFERENCES households (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_pantry_product FOREIGN KEY (product_id)
    REFERENCES products (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ------------------------------------------------------------
-- Listas de compras
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS shopping_lists (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  household_id INT UNSIGNED NOT NULL,
  nombre       VARCHAR(80) NOT NULL,
  created_at   DATETIME NULL,
  updated_at   DATETIME NULL,
  PRIMARY KEY (id),
  KEY idx_shopping_lists_household (household_id),
  CONSTRAINT fk_shopping_lists_household FOREIGN KEY (household_id)
    REFERENCES households (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ------------------------------------------------------------
-- Ítems de la lista
-- `nombre` se guarda además del product_id porque se puede anotar algo
-- que todavía no existe en el catálogo.
-- `origen` distingue lo cargado a mano de lo que sugirió el sistema.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS shopping_list_items (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  household_id INT UNSIGNED NOT NULL,
  list_id      INT UNSIGNED NOT NULL,
  product_id   INT UNSIGNED NULL,
  location_id  INT UNSIGNED NULL,
  nombre       VARCHAR(120) NOT NULL,
  cantidad     DECIMAL(10,2) NOT NULL DEFAULT 1.00,
  comprado     TINYINT(1) NOT NULL DEFAULT 0,
  repuesto     TINYINT(1) NOT NULL DEFAULT 0,
  origen       ENUM('manual','auto','prediccion') NOT NULL DEFAULT 'manual',
  created_at   DATETIME NULL,
  updated_at   DATETIME NULL,
  PRIMARY KEY (id),
  KEY idx_sli_household (household_id),
  KEY idx_sli_list (list_id),
  KEY idx_sli_product (product_id),
  KEY idx_sli_location (location_id),
  CONSTRAINT fk_sli_household FOREIGN KEY (household_id)
    REFERENCES households (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_sli_list FOREIGN KEY (list_id)
    REFERENCES shopping_lists (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_sli_product FOREIGN KEY (product_id)
    REFERENCES products (id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_sli_location FOREIGN KEY (location_id)
    REFERENCES locations (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ------------------------------------------------------------
-- Historial de consumo
-- Cada baja de stock deja un registro. Es la materia prima de la
-- predicción ("te quedás sin leche el jueves"). Sin updated_at: una
-- vez que pasó, no se edita.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS consumption_logs (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  household_id INT UNSIGNED NOT NULL,
  product_id   INT UNSIGNED NOT NULL,
  cantidad     DECIMAL(10,2) NOT NULL,
  created_at   DATETIME NULL,
  PRIMARY KEY (id),
  KEY idx_consumption_household (household_id),
  KEY idx_consumption_product (product_id),
  -- Las consultas de predicción filtran por producto y ordenan por fecha.
  KEY idx_consumption_product_fecha (product_id, created_at),
  CONSTRAINT fk_consumption_household FOREIGN KEY (household_id)
    REFERENCES households (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_consumption_product FOREIGN KEY (product_id)
    REFERENCES products (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ------------------------------------------------------------
-- Recetas generadas por IA
-- `ingredientes` y `pasos` son JSON (arrays de strings).
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS recipes (
  id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  household_id    INT UNSIGNED NOT NULL,
  titulo          VARCHAR(200) NOT NULL,
  ingredientes    JSON NOT NULL,
  pasos           JSON NOT NULL,
  tiempo_minutos  INT NULL,
  dificultad      VARCHAR(10) NULL,
  porciones       INT NULL,
  generada_por_ia TINYINT(1) NOT NULL DEFAULT 1,
  created_at      DATETIME NULL,
  updated_at      DATETIME NULL,
  PRIMARY KEY (id),
  KEY idx_recipes_household (household_id),
  CONSTRAINT fk_recipes_household FOREIGN KEY (household_id)
    REFERENCES households (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ------------------------------------------------------------
-- Invitaciones a un hogar
-- El `codigo` se comparte con la persona invitada.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS household_invitations (
  id                  INT UNSIGNED NOT NULL AUTO_INCREMENT,
  household_id        INT UNSIGNED NOT NULL,
  invited_by_user_id  INT UNSIGNED NOT NULL,
  email               VARCHAR(180) NOT NULL,
  nombre              VARCHAR(120) NULL,
  codigo              VARCHAR(12) NOT NULL,
  estado              ENUM('pendiente','aceptada','cancelada','rechazada') NOT NULL DEFAULT 'pendiente',
  expira_en           DATETIME NOT NULL,
  created_at          DATETIME NULL,
  updated_at          DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uniq_invitations_codigo (codigo),
  KEY idx_invitations_household (household_id),
  -- Buscar la invitación pendiente de un email dentro del hogar.
  KEY idx_invitations_email_estado (household_id, email, estado),
  CONSTRAINT fk_invitations_household FOREIGN KEY (household_id)
    REFERENCES households (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ------------------------------------------------------------
-- Tokens para restablecer la contraseña
-- Se guarda el HASH del token, no el token: si alguien lee la base, no
-- puede usar los pendientes para entrar a las cuentas.
-- `usado_en` deja el registro después de consumirlo (un solo uso).
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     INT UNSIGNED NOT NULL,
  token_hash  VARCHAR(255) NOT NULL,
  expira_en   DATETIME NOT NULL,
  usado_en    DATETIME NULL,
  created_at  DATETIME NULL,
  updated_at  DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uniq_reset_token_hash (token_hash),
  KEY idx_reset_user (user_id),
  CONSTRAINT fk_reset_user FOREIGN KEY (user_id)
    REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ------------------------------------------------------------
-- Historial de movimientos del hogar
-- `actor_nombre` se copia además del user_id: si la persona se va del
-- hogar, el historial tiene que seguir diciendo quién hizo qué.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS activity_logs (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  household_id  INT UNSIGNED NOT NULL,
  user_id       INT UNSIGNED NULL,
  actor_nombre  VARCHAR(120) NOT NULL,
  accion        ENUM('producto_creado','producto_editado','producto_borrado',
                     'stock_repuesto','stock_consumido','comprado',
                     'recibo_cargado','miembro_entro','miembro_salio') NOT NULL,
  objeto        VARCHAR(200) NOT NULL,
  cantidad      DECIMAL(10,2) NULL,
  created_at    DATETIME NULL,
  PRIMARY KEY (id),
  KEY idx_activity_household_fecha (household_id, created_at),
  KEY idx_activity_user (user_id),
  CONSTRAINT fk_activity_household FOREIGN KEY (household_id)
    REFERENCES households (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_activity_user FOREIGN KEY (user_id)
    REFERENCES users (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ------------------------------------------------------------
-- Dieta: perfil nutricional (uno por persona, no por hogar)
-- `calorias_objetivo` lo calcula el backend (Mifflin-St Jeor), no la IA.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS nutrition_profiles (
  id                 INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id            INT UNSIGNED NOT NULL,
  sexo               ENUM('masculino','femenino','otro') NOT NULL,
  edad               INT NOT NULL,
  altura_cm          INT NOT NULL,
  peso_kg            DECIMAL(5,1) NOT NULL,
  actividad          ENUM('sedentaria','ligera','moderada','intensa') NOT NULL,
  objetivo           ENUM('bajar','mantener','subir') NOT NULL,
  comidas_por_dia    INT NOT NULL DEFAULT 3,
  -- Para cuántas personas se cocina (multiplica cantidades, no calorías).
  porciones          INT NOT NULL DEFAULT 1,
  no_le_gustan       JSON NOT NULL,
  restricciones      JSON NOT NULL,
  calorias_objetivo  INT NOT NULL,
  created_at         DATETIME NULL,
  updated_at         DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uniq_nutrition_profiles_user (user_id),
  CONSTRAINT fk_nutrition_profiles_user FOREIGN KEY (user_id)
    REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ------------------------------------------------------------
-- Dieta: plan semanal (se guarda solo el último de cada persona)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS meal_plans (
  id                 INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id            INT UNSIGNED NOT NULL,
  semana_inicio      DATE NOT NULL,
  calorias_objetivo  INT NOT NULL,
  created_at         DATETIME NULL,
  updated_at         DATETIME NULL,
  PRIMARY KEY (id),
  KEY idx_meal_plans_user (user_id),
  CONSTRAINT fk_meal_plans_user FOREIGN KEY (user_id)
    REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ------------------------------------------------------------
-- Dieta: comidas del plan. `dia` 0 = lunes ... 6 = domingo.
-- `pasos` arranca NULL: la receta se pide a la IA al abrir la comida.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS meal_plan_meals (
  id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
  plan_id          INT UNSIGNED NOT NULL,
  dia              INT NOT NULL,
  momento          ENUM('desayuno','almuerzo','merienda','cena') NOT NULL,
  titulo           VARCHAR(200) NOT NULL,
  descripcion      VARCHAR(300) NULL,
  ingredientes     JSON NOT NULL,
  pasos            JSON NULL,
  pasos_porciones  INT NULL,
  calorias         INT NOT NULL,
  proteinas_g      INT NOT NULL,
  carbohidratos_g  INT NOT NULL,
  grasas_g         INT NOT NULL,
  tiempo_minutos   INT NULL,
  completada       TINYINT(1) NOT NULL DEFAULT 0,
  -- Lo descontado de la despensa al marcarla (para devolverlo al destildar).
  descontado       JSON NULL,
  created_at       DATETIME NULL,
  updated_at       DATETIME NULL,
  PRIMARY KEY (id),
  KEY idx_meal_plan_meals_plan (plan_id, dia),
  CONSTRAINT fk_meal_plan_meals_plan FOREIGN KEY (plan_id)
    REFERENCES meal_plans (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ------------------------------------------------------------
-- Dieta: seguimiento del peso (uno por persona y por día)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS weight_logs (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     INT UNSIGNED NOT NULL,
  fecha       DATE NOT NULL,
  peso_kg     DECIMAL(5,1) NOT NULL,
  created_at  DATETIME NULL,
  updated_at  DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uniq_weight_logs_user_fecha (user_id, fecha),
  CONSTRAINT fk_weight_logs_user FOREIGN KEY (user_id)
    REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

SET FOREIGN_KEY_CHECKS = 1;
