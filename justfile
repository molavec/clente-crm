# Comandos Docker Compose para clente-crm.
# Requiere `just` (https://github.com/casey/just); también sirve como referencia directa.

# Lista los comandos disponibles
default:
    @just --list

# --- Desarrollo (solo BD en Docker; Nuxt y migraciones en local con pnpm) ---

# Levanta únicamente PostgreSQL y espera a que esté sano
db-up:
    docker compose up -d --wait postgres

# Abre una terminal dentro del contenedor de PostgreSQL
db-sh:
    docker compose exec postgres sh

# --- Prueba local de la imagen de producción (profile `app`) ---

# Construye la imagen y levanta app + PostgreSQL en segundo plano (migra al arrancar)
app-up:
    docker compose --profile app up -d --build

# Reconstruye la imagen de `app` sin levantar los contenedores
app-build:
    docker compose --profile app build

# --- Inspección y ciclo de vida ---

# Muestra el estado de todos los contenedores (incluidos los detenidos)
ps:
    docker compose --profile app ps -a

# Muestra logs en vivo (opcionalmente de un servicio: `just logs app` o `just logs postgres`)
logs service="":
    docker compose --profile app logs -f {{service}}

# Detiene los contenedores sin eliminarlos
stop:
    docker compose --profile app stop

# Detiene y elimina contenedores y red (conserva los volúmenes de datos)
down:
    docker compose --profile app down
