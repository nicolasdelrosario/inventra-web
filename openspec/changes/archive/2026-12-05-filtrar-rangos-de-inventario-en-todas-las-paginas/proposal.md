## Why

Los editores numéricos usan el mínimo y el máximo de las filas visibles. Un límite válido puede quedar fuera de ese intervalo aunque coincida con una fila de otra página. PostgreSQL también recibe algunos límites decimales o grandes como enteros de 32 bits y rechaza la consulta.

## What Changes

- Permitir editar los dos límites de forma independiente en los filtros básicos, avanzados y por comandos.
- Usar campos «Desde» y «Hasta» en el filtro básico. Eliminar el deslizador generado a partir de los valores de la página.
- Compartir la comparación inclusiva de los rangos en los servicios que los exponen y conservar la precisión monetaria de los importes en céntimos.

## Capabilities

### Modified Capabilities

- `filtros-y-exportacion` define los límites numéricos en listados paginados y el alcance de sus resultados.

## Impact

El cambio alcanza los rangos de Productos, Variantes, Control de stock y Lotes, incluidas sus exportaciones. Se mantienen las claves de URL, la validación de entrada, los permisos y la separación por empresa.
