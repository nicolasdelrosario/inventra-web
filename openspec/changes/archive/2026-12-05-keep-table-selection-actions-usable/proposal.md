## Why

La barra flotante de selección se corta en pantallas estrechas y repite el botón de eliminación del listado. Limpiar la selección solo desmarca las filas de la página actual, por lo que otras filas reaparecen marcadas al volver a su página.

## What Changes

- Mostrar las acciones de selección en una barra adaptable junto a la tabla y ofrecer un solo botón de eliminación por selección para los roles autorizados.
- Limpiar también las filas marcadas en otras páginas cuando se pulsa «Limpiar selección» o Escape.
- Conservar la selección al exportarla o cuando falla una eliminación.

## Capabilities

### Modified Capabilities

- `filtros-y-exportacion` incorpora el alcance y la presentación de las acciones de selección.

## Impact

Componentes de tabla y diseño compartido. Los endpoints, permisos y reglas de negocio quedan fuera del alcance.
