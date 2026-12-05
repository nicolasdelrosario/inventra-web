# Proposal

## Why

Si un producto o una variante cambia después de elegirlo, el registro puede rechazar la partida con un mensaje general y dejar habilitado el mismo envío. Con varias partidas, la persona tiene que buscar qué selección corregir.

## What Changes

- Identificar el campo rechazado y conservar la selección y los datos de las demás partidas en el borrador.
- Mostrar el aviso junto al campo, enfocarlo y bloquear el registro mientras permanezca la selección inválida.
- Verificar el rechazo y la corrección de partidas de un mismo borrador con Playwright y comprobar la integridad de inventario con PostgreSQL.

## Capabilities

### Modified Capabilities

- `operaciones-inventario` incorpora la recuperación de referencias de catálogo en movimientos.

## Impact

El cambio alcanza la validación del servicio de movimientos y su hoja de registro. Las reglas de ajustes, recepciones de compra y retiros de stock permanecen vigentes.
