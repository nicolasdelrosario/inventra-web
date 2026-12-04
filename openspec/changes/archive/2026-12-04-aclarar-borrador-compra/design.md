## Context

El catálogo de compra trae opciones de proveedor, almacén y variantes. La persistencia y las operaciones de inventario usan enteros en céntimos.

## Decisions

- Iniciar un borrador y las partidas añadidas con referencias sin seleccionar. Conservar las referencias y costos guardados al abrir una edición.
- Reutilizar los componentes de búsqueda y selección del proyecto para escoger variantes por nombre de producto, variante o SKU.
- Aceptar coma o punto decimal en el costo con hasta dos decimales. Inicializarlo con el costo de catálogo al elegir la variante y validar el límite de céntimos antes de guardar.
