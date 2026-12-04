# Proposal

## Why

Las tablas de proveedores, opciones y variantes de una misma ficha leen los mismos parámetros. Paginar una tabla puede dejar otra sin filas, y sus filtros pueden afectar resultados ajenos a la acción. La búsqueda básica de proveedores tampoco aplica el nombre ingresado.

## What Changes

- Guardar página, tamaño, orden y filtros por tabla, incluido el modo de filtrado. Verificar que se mantengan al recargar y que se exporten las coincidencias de la tabla elegida.
- Aplicar el buscador de la tabla de proveedores al nombre y asociar cada tabla a un encabezado visible.
- Adaptar enlaces anteriores conservando los valores compatibles. Mantener fuera de alcance los cambios al catálogo y a la autorización.

## Capabilities

### Modified Capabilities

- `filtros-y-exportacion` incorpora el estado independiente de las tablas en la ficha de producto.

## Impact

Ficha protegida, consultas de tablas y exportaciones dentro del producto.
