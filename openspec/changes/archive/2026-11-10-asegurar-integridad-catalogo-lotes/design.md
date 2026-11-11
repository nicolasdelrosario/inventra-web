## Context

Ver `proposal.md` para la motivación y los deltas de `specs/`. El proyecto separa validación, consultas y servicios por dominio; el esquema relacional se mantiene en `src/server/db/schema.ts`. Los límites numéricos exactos deben derivarse de reglas de dominio existentes antes de implementarse, no inventarse en esta propuesta.

## Goals / Non-Goals

**Goals:** aplicar las invariantes en los límites de escritura del servidor, preservar atomicidad con los cambios de inventario y proteger referencias existentes.

**Non-Goals:** cambiar FIFO, reconstruir datos automáticamente, ni definir migraciones destructivas o una estrategia automática de saneamiento.

## Decisions

- Verificar `hasLots` junto con los saldos pertinentes bajo la misma protección transaccional/serializada usada para evitar carreras de inventario. La alternativa de validar solo antes de guardar deja una ventana de concurrencia.
- Proteger referencias de valores de opción tanto en las mutaciones de dominio como mediante integridad persistente apropiada, sin borrar ni reescribir asociaciones existentes. La elección concreta de restricción debe respetar el esquema actual.
- Compartir criterios de validación en las entradas de creación y actualización del servidor; establecer límites explícitos tras localizar los límites ya aceptados por dominio y almacenamiento.
- Auditar datos existentes y documentar incompatibilidades antes de cualquier cambio de esquema. No ejecutar backfill automático; cualquier migración requerida deberá ser no destructiva y conservar datos/historial.

## Risks / Trade-offs

- [Bloqueo de escrituras durante carreras] → mantener la sección protegida acotada y probar movimientos concurrentes.
- [Datos existentes no cumplen cardinalidad o límites] → medir y reportar antes de imponer restricciones; definir resolución explícita, sin borrado automático.
- [Límites actuales no documentados] → confirmar los límites con dominio y esquema antes de codificar; no se puede cerrar ese detalle solo con esta propuesta.

## Migration Plan

Inspeccionar datos existentes y compatibilidad de esquema; introducir únicamente cambios no destructivos que preserven claves y asociaciones; desplegar validación y probar rollback de código/esquema sin alterar historial. No se prescribe una migración automática de datos.
