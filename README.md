# Clente CRM

**El CRM Open Source hecho con Nuxt.** Gestiona tus deals, contactos y organizaciones con un tablero Kanban, listas con filtros y vistas guardadas, y agentes IA vía MCP. Autoalojado y gratis.

> Me cansé de pagar por un CRM. Así que hice uno.

- **Sitio y documentación:** https://molavec.github.io/clente-crm
- **Stack:** Vue · Nuxt · daisyUI · Drizzle · PostgreSQL

## Funciones

- Tablero en carriles: arrastra deals entre etapas, contrae etapas, KPIs del pipeline.
- Probabilidad por etapa, ajustable a mano en cada deal.
- Listas de deals, contactos y empresas con filtros, orden, columnas y vistas guardadas.
- Fichas de deal, contacto y empresa con notas y edición en línea.
- Servidor MCP para que un agente de IA cree deals y registre notas.

## Instalación con Docker

Requisitos: Docker con `compose`. No hace falta Node ni clonar el repositorio.

```bash
mkdir clente-crm && cd clente-crm
curl -fsSLO https://raw.githubusercontent.com/molavec/clente-crm/main/deploy/docker-compose.yml
curl -fsSL https://raw.githubusercontent.com/molavec/clente-crm/main/deploy/.env.example -o .env
# Edita .env: define POSTGRES_PASSWORD y MCP_API_KEY (openssl rand -hex 32)
docker compose up -d
```

Abre http://localhost:3000. Las migraciones y los datos iniciales se aplican solos al arrancar. HTTPS, actualizaciones, respaldos y n8n en la [guía de Docker](https://molavec.github.io/clente-crm/docs/despliegue/servidor/docker).

## Desarrollo

Requisitos: Node.js 22+, pnpm y Docker.

```bash
git clone https://github.com/molavec/clente-crm.git
cd clente-crm
pnpm install
cp .env.example .env
pnpm db:up && pnpm db:migrate && pnpm db:seed
pnpm dev
```

Abre http://localhost:3000. La guía completa está en la [documentación](https://molavec.github.io/clente-crm/docs/desarrolladores/primeros-pasos/entorno-de-desarrollo).

### Probar la imagen de Docker en local

El perfil `app` de `docker-compose.yml` construye la imagen de producción (`Dockerfile`) y la levanta junto a PostgreSQL. Sirve para validar el contenedor antes de publicarlo; para desarrollar usa `pnpm dev`.

```bash
pnpm docker:app            # o: docker compose --profile app up --build
```

Abre http://localhost:3000 (cambia el puerto con `APP_PORT`). Las migraciones se aplican solas al arrancar. Para detener todo: `pnpm db:down`. La publicación en GHCR está en la [guía de la imagen de Docker](https://molavec.github.io/clente-crm/docs/desarrolladores/guias/imagen-docker). Si usas [`just`](https://github.com/casey/just), `just --list` muestra atajos equivalentes (`just app-up`, `just logs app`, `just down`…).

### Usar tu propio PostgreSQL

`pnpm db:up` levanta un PostgreSQL en Docker, pero sirve cualquier PostgreSQL 18+ (local o remoto). En ese caso no ejecutes `pnpm db:up`: crea la base de datos y ajusta `.env`.

```bash
createdb -U <usuario> clentecrm
```

```
DATABASE_URL=postgres://<usuario>:<contraseña>@localhost:<puerto>/clentecrm
```

Después ejecuta `pnpm db:migrate && pnpm db:seed` como arriba. `.env.example` usa el puerto 5432: si ya está ocupado (por ejemplo, por otro PostgreSQL local), cambia `POSTGRES_PORT` y el puerto de `DATABASE_URL` en vez de levantar un segundo servidor en el mismo puerto.

## Estructura

```text
app/        # Frontend del CRM (Vue + daisyUI)
server/     # API, base de datos (Drizzle) y servidor MCP
deploy/     # docker-compose.yml y .env.example para autoalojar
landing/    # Sitio público: landing, documentación y blog (Docus)
shared/     # Tipos, utilidades y tokens de tema compartidos
```

`pnpm landing:dev` levanta el sitio público en el puerto 3100.

## Contribuir

¡Las contribuciones son bienvenidas! Lee [CONTRIBUTING.md](CONTRIBUTING.md) antes de abrir un pull request.

## Licencia

Copyright (C) 2026 Miguel Olave

Este programa es software libre: puedes redistribuirlo y/o modificarlo bajo los términos de la
GNU Affero General Public License publicada por la Free Software Foundation, versión 3.

Este programa se distribuye con la esperanza de que sea útil, pero SIN NINGUNA GARANTÍA; ni
siquiera la garantía implícita de COMERCIABILIDAD o IDONEIDAD PARA UN PROPÓSITO PARTICULAR.
Consulta la GNU Affero General Public License para más detalles. Deberías haber recibido una
copia junto con este programa en el archivo [LICENSE](LICENSE); si no, consulta
<https://www.gnu.org/licenses/>.

**Términos adicionales (AGPLv3, sección 7b):** consulta [NOTICE](NOTICE). En resumen: las
versiones que se ofrezcan a usuarios deben conservar el aviso "Código fuente · AGPLv3" con el
enlace al código, y la atribución "Powered by Clente CRM".
