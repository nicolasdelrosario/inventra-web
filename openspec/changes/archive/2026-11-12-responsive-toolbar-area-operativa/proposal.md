# Proposal

## Why

Las barras compartidas de filtros y acciones pierden usabilidad en anchos estrechos: en Movimientos a 390px la toolbar ocupa 252px de alto y los controles quedan en 28px; a 768px, con sidebar visible, filtros quedan sin ancho y desbordan. El mismo patrón se comparte en listados operativos, por lo que la corrección debe cubrir consumidores comunes y verificarse también con sidebar abierto.

## What Changes

- Definir comportamiento responsive transversal para filtros, acciones, sort, opciones de tabla y paginación en los listados consumidores de las toolbars compartidas.
- Revisar también los filtros y la paginación propios de Reportes y Auditoría, y corregir problemas responsive confirmados sin cambiar sus funciones.
- Evitar desbordamiento y compresión ilegible; permitir que filtros y acciones se organicen en varias filas o se adapten al espacio disponible.
- Mantener controles accesibles por teclado y lector de pantalla, así como permisos existentes y alcances de exportación.
- Validar visualmente a 320, 390, 768, 1024 y desktop, con sidebar abierto y cerrado donde aplique.
- Fuera de alcance: cambios de consultas, dominio, autorización de servidor, formato/alcance de exportación o navegación del sidebar.

## Capabilities

### New Capabilities
- Ninguna.

### Modified Capabilities
- `filtros-y-exportacion`: establece presentación usable y accesible de controles compartidos en listados, sin alterar semántica ni autorización de filtros/exportación.

## Impact

- Componentes compartidos `src/components/data-table/` y sus consumidores identificados en 15 listados de `src/models/*/components/*table*.tsx`, incluyendo Movimientos y sus toolbars avanzada y básica.
- Verificación visual en anchos y estados de sidebar indicados; lint/typecheck y pruebas focalizadas disponibles.
