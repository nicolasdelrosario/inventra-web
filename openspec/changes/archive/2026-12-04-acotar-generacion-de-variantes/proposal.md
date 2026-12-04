## Why

El generador prepara todas las combinaciones antes de comprobar el máximo de 100. La vista previa puede bloquearse y el endpoint permite enviar tandas que la interfaz anuncia como inválidas.

## What Changes

- Acotar la vista previa antes de expandir las combinaciones y comunicar el límite dentro del diálogo.
- Aplicar el máximo de 100 en el endpoint y validar las referencias de una tanda dentro de la misma transacción.
- Mantener los SKU editados visibles ante un rechazo y explicar cómo corregirlos.

## Capabilities

### Modified Capabilities

- `experiencia-global`: vista previa, límite y recuperación de errores al generar variantes del producto.

## Impact

La generación colectiva admite de 1 a 100 variantes por solicitud. Conserva el formato de las combinaciones, la creación individual y las reglas de empresa, opciones, SKU y atomicidad. La aceptación requiere verificar los límites, el rechazo íntegro de referencias inválidas y la recuperación desde el diálogo.
