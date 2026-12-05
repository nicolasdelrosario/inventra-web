## Why

El selector permite asignar como padre una subcategoría. El servidor acepta esa relación y también acepta que una categoría sea su propio padre. Al editar una categoría por API, omitir las etiquetas borra las asignaciones existentes.

## What Changes

- Validar la jerarquía de categorías por empresa y excluir del selector los padres que formarían un ciclo.
- Conservar el padre y las etiquetas cuando la edición omite esos datos.
- Abrir cada edición con los datos de la fila elegida y aplicar el patrón móvil y de teclado de las hojas del catálogo.

## Capabilities

### Modified Capabilities

- `operaciones-inventario`: integridad de la jerarquía y edición de categorías.

## Impact

Servicio y rutas de categorías, selector de categoría padre, formularios y pruebas con PostgreSQL y navegador.
