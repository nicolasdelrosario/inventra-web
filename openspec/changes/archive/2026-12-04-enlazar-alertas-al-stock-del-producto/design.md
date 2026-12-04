# Design

## Context

El stock bajo se calcula por producto y empresa. El enlace debe abarcar todas las posiciones del producto. El listado y el CSV completo ya comparten parser y servicio para aplicar alcances y filtros.

## Decisions

- Enlazar a Control de stock con `stockProductId`, un identificador de producto independiente de los filtros editables.
- Validar el identificador y aplicarlo en la condición común del listado sobre el producto unido dentro de la empresa activa. La misma condición alimenta las filas, la paginación y el CSV completo.
- Usar el nombre del catálogo de la empresa en el aviso de alcance cuando esté disponible. Mantener el acceso general al stock para enlaces vacíos o ajenos.
