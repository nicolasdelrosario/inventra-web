## Context

El catálogo ya usa transacciones de selección y muestra conflictos en el diálogo. Los lotes necesitan comprobar saldo e historial bajo bloqueo antes de intentar el borrado.

## Decisions

- Reutilizar el límite de 100 identificadores y los permisos de los endpoints individuales.
- Bloquear los lotes en el orden de creación e identificador que usa la asignación automática. Comprobar saldo y referencias para todos los lotes seleccionados.
- Conservar la protección de las claves foráneas y traducir sus conflictos al mismo estado `409` del catálogo.
- Compartir el diálogo de confirmación, espera y error. Los mensajes de conflicto explican cuándo quitar un lote de la selección o desactivar un almacén.
