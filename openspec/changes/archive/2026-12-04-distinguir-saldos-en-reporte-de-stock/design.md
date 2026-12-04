# Design

## Context

Los reportes de stock actual y por almacén consultan las mismas posiciones. El índice `stock_unique` garantiza una fila por empresa, producto, variante y almacén. Control de stock ya usa una expresión para determinar el saldo transferible de cada posición.

## Decisions

- Reutilizar la expresión de saldo transferible en Control de stock y en el reporte. La expresión considera las reservas y, cuando corresponde, el saldo de lotes vigentes.
- Consultar directamente la cantidad de cada posición para ambos reportes y seleccionar los dos saldos adicionales en «Stock actual». Conservar el alcance por empresa, filtros, orden y límite de resultados.
- Usar las mismas columnas de datos para la tabla y el CSV. Añadir las columnas al final del encabezado del CSV existente.
