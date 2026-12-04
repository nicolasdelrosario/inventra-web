## Why

Los dos menús avanzados ofrecen «Relativo a hoy» mediante un calendario de fechas absolutas. La consulta espera una cantidad y una unidad, por lo que el filtro se ignora y la exportación puede incluir filas fuera de la intención del usuario.

## What Changes

- Editar la cantidad y la unidad del intervalo en ambos menús de filtros.
- Calcular el intervalo desde el día civil de Lima y usarlo tanto en la tabla como en el CSV.
- Mantener las expresiones URL válidas y evitar que una expresión inválida amplíe la consulta.

## Capabilities

### Modified Capabilities

- `filtros-y-exportacion` especifica la edición y aplicación de intervalos relativos.

## Impact

El cambio afecta al operador relativo de las tablas del inventario. El formato de exportación, los operadores absolutos y la autorización conservan sus contratos.
