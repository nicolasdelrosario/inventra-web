## Context

El listado ya conserva el contexto de búsqueda, estado y página. La ficha conoce el identificador autorizado del proveedor.

## Goals / Non-Goals

- Permitir revisar el historial de un proveedor activo o inactivo.
- Conservar el alcance por empresa y permisos y la recuperación de páginas sin resultados.

## Decisions

- Añadir `supplierId` al contexto existente. Validar el identificador y acotar la consulta a la relación de proveedor de la empresa activa antes de aplicar búsqueda y estado.
- Mostrar el alcance por encima de los filtros. «Limpiar» restablece término y estado y conserva el proveedor. «Ver todas las órdenes» vuelve al listado general.
- Reutilizar los enlaces existentes de filtro y regreso para propagar el proveedor por las rutas de compra.

## Risks / Trade-offs

- La ficha puede llevar a una consulta sin coincidencias. El listado indica el estado vacío y ofrece acceso a las demás órdenes.
