# Proposal

## Why

El alta general permite crear un lote para un producto sin seguimiento por lotes. El lote queda registrado pero no puede usarse en una entrada bajo esa configuración. El selector también carga el catálogo activo completo para buscar un producto.

## What Changes

- Buscar en el selector general por nombre o SKU entre productos con seguimiento, dentro de la empresa activa.
- Reutilizar el selector de catálogo y sus estados de recuperación también para variantes.
- Rechazar el alta cuando el producto vigente carece de seguimiento, incluso si se desactivó después de abrir el formulario.

## Capabilities

### New Capabilities

### Modified Capabilities

- `ciclo-lotes` incorpora la selección elegible y la validación vigente al crear un lote.

## Impact

El alcance comprende la búsqueda y el alta de lotes nuevos. Se conservan los lotes existentes, su mantenimiento y el acceso al historial. Los saldos solo cambian por las operaciones de inventario previstas.
