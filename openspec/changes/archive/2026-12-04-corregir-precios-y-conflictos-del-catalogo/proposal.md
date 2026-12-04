# Proposal

## Why

El alta y la edición de productos y variantes muestran precios en soles, pero aplican la validación de céntimos antes de convertirlos. Además, un conflicto con un código existente puede interrumpir el guardado con un mensaje genérico.

## What Changes

- Aceptar importes en soles con coma o punto y hasta dos decimales. Verificar el valor exacto en céntimos al crear y al editar.
- Identificar errores de precio en el campo y mantener los datos editables tras un rechazo. Rechazar nombres y SKU formados solo por espacios y permitir quitar el código de barras opcional.
- Presentar conflictos de SKU y código de barras de la empresa como errores recuperables, incluida la generación en grupo de variantes. Mantener fuera del alcance migraciones y cambios en la política de unicidad.

## Capabilities

### Modified Capabilities

- `operaciones-inventario` incorpora la validación de precios en el formulario y la recuperación de conflictos al editar el catálogo.

## Impact

Formularios, esquemas y escrituras de productos y variantes. Pruebas de validación y de transacciones.
