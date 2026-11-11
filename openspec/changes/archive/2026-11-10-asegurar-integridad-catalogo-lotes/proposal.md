## Why

Las modificaciones de configuración del catálogo pueden dejar relaciones inconsistentes entre productos, lotes, variantes y valores de opciones. Reglas uniformes de validación también evitan que configuraciones inválidas lleguen a persistirse por distintos puntos de entrada.

## What Changes

- Definir garantías para cambiar `hasLots` cuando existen existencias y para validar la operación frente a escrituras concurrentes.
- Preservar valores de opciones referenciados por variantes y exigir como máximo/unívocamente un valor por opción en cada variante.
- Validar que precios y umbrales sean enteros dentro de límites explícitos, rechazando decimales, valores fuera de rango y entradas inválidas.
- Incorporar pruebas focalizadas y considerar la compatibilidad de datos existentes y la seguridad de migraciones.

## Capabilities

### New Capabilities

### Modified Capabilities
- `ciclo-lotes`: impedir transiciones `hasLots` incompatibles con existencias y protegerlas frente a concurrencia.
- `acceso-y-membresias`: conservar integridad de valores de opciones referenciados y validar cardinalidad de opciones por variante.
- `operaciones-inventario`: exigir precios y umbrales enteros y dentro de límites válidos.

## Impact

Se prevén cambios en validación y servicios de productos, variantes/opciones y datos relacionados con operaciones de inventario, además de pruebas. Las decisiones de persistencia deberán respetar las transacciones existentes, el aislamiento por tenant y el historial kardex. No se propone cambiar la política FIFO ni automatizar migraciones de datos.
