## Context

El módulo de adjuntos ya cuenta con datos y objetos potencialmente existentes. La petición es retirar las subidas, no purgar el historial.

## Goals / Non-Goals

**Goals:**
- Impedir cargas y borrados nuevos desde UI, API, adaptador y worker.
- Conservar listado y descarga autorizados de registros `ready`.
- Preservar tablas, migraciones, configuración y datos históricos sin cambios.

**Non-Goals:**
- Migrar, depurar o borrar adjuntos o tombstones.
- Eliminar el soporte de URL del logo o de otros campos URL.
- Retirar la dependencia S3 mientras sea necesaria para descargas históricas.

## Decisions

- La API de adjuntos solo registra GET de listado y GET de descarga; POST y DELETE dejan de existir.
- El adaptador S3 solo implementa lecturas. Se retiran el worker, los caminos de cleanup y los permisos de escritura de adjuntos.
- Se conservan la tabla `attachments`, `attachment_object_cleanup_queue`, columnas, migraciones y variables S3, sin operar la cola desde la aplicación.
- Las descargas conservan comprobación de tenant y permiso de lectura antes de acceder al almacenamiento.
- El formulario de empresa sigue presentando el logo existente por URL, pero no incluye control de carga.

## Risks / Trade-offs

- Los objetos que ya estén referenciados por tombstones no se borrarán automáticamente; esto es intencional para preservar datos.
- La infraestructura S3 y sus credenciales de lectura siguen siendo necesarias para descargar objetos históricos.
- Otros procesos externos al repositorio que eliminen objetos deben detenerse por separado; este cambio retira el worker de la aplicación.

## Migration Plan

No ejecutar migraciones ni modificar filas. Desplegar código que retire las operaciones de escritura mientras conserva el esquema, los objetos y la lectura.
