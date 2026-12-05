# Design

## Context

La clave foránea de productos a unidades de medida puede poner la unidad en nulo al eliminarla. Los selectores ya ofrecen solo unidades activas. Las bajas múltiples de almacenes usan una transacción y el diálogo compartido para explicar conflictos.

## Goals

Conservar las asignaciones guardadas de productos y comunicar las opciones al editar o intentar eliminar una unidad.

## Decisions

- Bloquear las unidades seleccionadas en orden estable antes de comprobar referencias. Si existe una referencia o falta una unidad autorizada, rechazar toda la baja.
- Verificar y bloquear en modo compartido la unidad en una asignación nueva de producto. Al editar otros campos, conservar la unidad anterior aunque ahora esté inactiva.
- Reutilizar el diálogo de selección para mantener visibles el conflicto y las acciones. El selector de producto identifica por nombre la unidad anterior cuando deja de estar disponible.
- Compartir el esquema de alta y edición. Mostrar errores para nombres o abreviaciones vacíos o duplicados y aislar cada borrador por fila.

## Risks / Trade-offs

Una alta de producto y una baja de unidad pueden esperar a que termine la otra transacción. Solo se confirma una baja cuando la unidad sigue sin referencias.
