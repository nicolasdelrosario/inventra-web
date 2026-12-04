## Why

Drizzle Kit falla al exportar el esquema por dos valores predeterminados de tipo `BigInt`. Las integraciones que preparan una base PostgreSQL vacía se quedan sin tablas.

## What Changes

- Expresar el cero de los importes del kardex como un valor SQL que Drizzle Kit pueda exportar.
- Verificar la exportación desde la suite habitual y volver a ejecutar las integraciones en bases desechables.
- Fuera de alcance quedan cambios del esquema físico, migraciones y cambios en la valoración del inventario.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

Ninguna. El cambio corrige la generación del SQL de prueba y conserva el DDL esperado (`skip_specs: true`).

## Impact

- Esquema Drizzle del kardex y preparación de las pruebas de integración.
- Criterios de aceptación. La exportación normal produce el mismo DDL que la exportación de referencia, conserva ambas columnas `bigint` con cero predeterminado y permite ejecutar las integraciones sin la precarga local.
