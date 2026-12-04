## Why

El listado de órdenes carga el formulario de alta y sus variantes antes de mostrar las órdenes. Al crecer el historial, también resulta difícil localizar una orden por su número, proveedor o estado.

## What Changes

- Mostrar primero las órdenes recientes y permitir buscar por número o proveedor y filtrar por estado.
- Paginar los resultados sin perder los filtros y presentar filas utilizables en móvil.
- Abrir el formulario de alta desde una acción visible para quienes tienen permiso de creación y cargar sus opciones al entrar.

## Capabilities

### Modified Capabilities

- `ordenes-compra` especifica la consulta del historial de órdenes y el acceso al formulario de alta.

## Impact

El cambio afecta la consulta y la página del listado, y añade una ruta de creación dentro de órdenes de compra.
