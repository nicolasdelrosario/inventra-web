<p align="center">
  <img src="public/logo.png" alt="" width="76" height="76">
</p>

<h1 align="center">Inventra</h1>

<p align="center">
  Gestión de inventario multiempresa para controlar existencias, compras y movimientos.
</p>

<p align="center">
  <a href="https://inventra.nicolasdelrosario.com"><strong>Ver el sitio</strong></a> ·
  <a href="https://inventra.nicolasdelrosario.com/demo"><strong>Probar la demo</strong></a>
</p>

<p align="center">
  <a href="#funcionalidades">Funcionalidades</a> ·
  <a href="#inicio-rápido">Inicio rápido</a> ·
  <a href="#configuración">Configuración</a> ·
  <a href="#arquitectura">Arquitectura</a> ·
  <a href="#verificación">Verificación</a> ·
  <a href="#despliegue">Despliegue</a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/portada-oscuro.png">
  <img src="docs/images/portada-claro.png" alt="Portada de Inventra con un almacén ilustrativo, su saldo y su kardex">
</picture>

La demo abre un espacio propio con datos ficticios, sin registro, y se elimina a las dos horas.

## Funcionalidades

| Área                   | Qué puedes hacer                                                                                                                                                          |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Catálogo**           | Organizar productos, categorías, unidades, variantes con SKU propio, proveedores, etiquetas y campos personalizados.                                                      |
| **Inventario**         | Consultar existencias por almacén, variante y lote. Registrar entradas, salidas, transferencias y ajustes. Revisar el historial y los descuadres desde Kardex.            |
| **Compras**            | Preparar órdenes, registrar su envío al proveedor y recibir partidas de forma parcial o completa. Cada recepción actualiza las existencias y deja un movimiento asociado. |
| **Alertas y reportes** | Revisar stock bajo y vencimientos, consultar indicadores y exportar reportes en CSV.                                                                                      |
| **Empresas y acceso**  | Cambiar de empresa según las membresías activas, gestionar invitaciones y consultar la auditoría según los permisos del rol.                                              |

| Resumen | Control de stock |
| --- | --- |
| ![Resumen con métricas, valoración y actividad de los últimos siete días](docs/images/panel-resumen.png) | ![Control de stock con saldo, reservado y transferible por almacén](docs/images/panel-stock.png) |

Los adjuntos históricos de productos, proveedores, movimientos y órdenes se pueden consultar y descargar con permiso de lectura. Los formatos y las restricciones están en la [guía de adjuntos](src/models/attachments/README.md).

## Inicio rápido

Usa Node.js 24, pnpm 11 y Docker con Compose. El entorno local usa PostgreSQL 16.

```bash
git clone https://github.com/nicolasdelrosario/inventra-web.git
cd inventra-web
pnpm install --frozen-lockfile
docker compose up -d postgres
```

Crea tu configuración local y sustituye `JWT_SECRET` por un valor generado con `openssl rand -hex 32`.

```bash
cp .env.example .env
```

Cuando PostgreSQL acepte conexiones, prepara el esquema en **una base local vacía** y arranca la app.

```bash
docker compose exec -T postgres pg_isready -U inventra -d inventra_db
pnpm db:push
pnpm dev
```

Abre [http://localhost:3000/demo](http://localhost:3000/demo) y elige «Iniciar demo» para entrar al panel con datos ficticios. Una base nueva empieza sin usuarios y el registro público está cerrado, así que fuera de la demo necesitas una cuenta aprovisionada o una invitación válida.

La referencia de la API está en [`/api/v1/openapi`](http://localhost:3000/api/v1/openapi) con la aplicación en ejecución.

## Configuración

[`.env.example`](.env.example) contiene todas las variables y [`src/env.mjs`](src/env.mjs) las valida al arrancar.

| Variable | Cuándo hace falta |
| --- | --- |
| `DATABASE_URL`, `JWT_SECRET`, `NEXT_PUBLIC_API_URL` | Siempre. |
| `APP_URL` | Para los enlaces de invitación y recuperación, y para verificar el origen de las solicitudes. |
| `COOKIE_SECURE` | `false` en local con HTTP. |
| `TRUSTED_PROXY_IP_HEADER` | Para habilitar la demo y las cuotas por IP. |
| `CRON_SECRET` | Para la limpieza programada de la demo. |
| `SMTP_*` | Para enviar invitaciones y enlaces de recuperación. |
| `S3_*` | Para descargar adjuntos históricos. |

## Arquitectura

- **Interfaz** con Next.js App Router, React, TypeScript, Tailwind CSS, shadcn/ui y TanStack.
- **API** con Elysia bajo `/api/v1`, cliente tipado con Eden y validación con Zod.
- **Persistencia** con PostgreSQL y Drizzle. El servidor verifica la sesión y los permisos y limita las consultas de cada espacio a su empresa activa.

```text
src/app/          Páginas, rutas de API y composición del panel
src/models/       Módulos de dominio, servicios, validación y componentes
src/server/db/    Esquema y conexión a PostgreSQL
src/components/   Componentes compartidos
db/migrations/    Migraciones SQL manuales
openspec/         Especificaciones y cambios del proyecto
tests/            Pruebas automatizadas y recorridos de navegador
```

## Verificación

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

`pnpm test` ejecuta las pruebas de Node.js. Los casos de integración se activan con las variables indicadas en cada archivo. Para ejecutar la integración de acceso, crea una base local desechable:

```bash
docker compose exec -T postgres createdb -U inventra access_test
TEST_ACCESS_DATABASE_URL=postgresql://inventra:inventra@127.0.0.1:5432/access_test \
  INTEGRATION_ALLOW_SCHEMA_RESET=1 pnpm test:integration
```

Los [recorridos de navegador](tests/browser/) cubren flujos como el acceso, el cambio de empresa, el inventario, las compras y los reportes. Los cambios de comportamiento se documentan en [OpenSpec](openspec/specs/) y las convenciones de interfaz están en [`DESIGN.md`](DESIGN.md).

## Despliegue

1. **Base de datos.** Revisa las [migraciones SQL](db/migrations/README.md) antes de actualizar una base existente. El comando `pnpm db:push` del inicio rápido está reservado al entorno local vacío.
2. **URL y secretos.** Configura `APP_URL` y `NEXT_PUBLIC_API_URL` con el origen HTTPS canónico. Guarda `DATABASE_URL`, `JWT_SECRET` y las credenciales de SMTP o S3 en las variables del despliegue.
3. **IP del cliente.** Usa `TRUSTED_PROXY_IP_HEADER=x-forwarded-for` cuando Vercel recibe el tráfico directamente y sobrescribe ese encabezado con una sola IP del cliente. Con un proxy intermedio, usa el encabezado que establece la infraestructura confiable. Verifica la configuración en el entorno desplegado antes de activar las cuotas por IP. [Encabezados de Vercel](https://vercel.com/docs/headers/request-headers).
4. **Limpieza de la demo.** La demo usa un espacio aislado que vence a las dos horas. [`vercel.json`](vercel.json) programa `demo-cleanup` cada 15 minutos mediante un `POST` autenticado. Configura `CRON_SECRET` con un valor aleatorio de al menos 32 caracteres y comprueba la última ejecución en Vercel Schedules. Las tareas nuevas en Preview empiezan inactivas. Si habilitas la limpieza allí, usa una base de prueba aislada. [Entornos de Schedules](https://vercel.com/docs/schedules/concepts#environments).
