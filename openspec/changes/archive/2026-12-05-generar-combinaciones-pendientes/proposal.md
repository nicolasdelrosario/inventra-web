# Proposal

## Why

El diálogo vuelve a preparar todas las combinaciones del producto. Si una ya tiene variante, el SKU sugerido puede provocar un conflicto o, si el SKU guardado es distinto, la misma combinación puede crearse otra vez.

## What Changes

- Consultar las opciones, los precios y las combinaciones existentes al abrir la generación. Mostrar las pendientes sin depender de los filtros o de la página de variantes.
- Mantener el máximo de 100 variantes por tanda y aplicar el límite de la vista previa a las combinaciones pendientes.
- Revalidar la generación de pendientes en la transacción. Ante un conflicto, permitir actualizar la vista previa conservando los SKU editados de las combinaciones que todavía faltan.

## Capabilities

### New Capabilities

### Modified Capabilities

- `experiencia-global`: generación de combinaciones pendientes y recuperación cuando se guardan desde otra sesión.

## Impact

Afecta el diálogo de generación, la carga de variantes en la ficha y los contratos de vista previa y generación. La edición individual y los clientes anteriores que envían tandas explícitas conservan su contrato. El inventario registrado queda fuera del alcance.
