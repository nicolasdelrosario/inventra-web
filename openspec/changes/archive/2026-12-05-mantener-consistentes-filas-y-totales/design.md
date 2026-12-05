## Context

El aislamiento predeterminado de PostgreSQL permite que dos sentencias de un listado observen estados distintos. Algunos listados ya agrupan sus consultas en una transacción con ese aislamiento.

## Decisions

- Usar una transacción de solo lectura con lectura repetible para los listados que recuperan el total y las filas en sentencias diferentes.
- Incluir en la misma lectura los datos asociados que enriquecen esas filas, como etiquetas, valores de opciones y campos personalizados.
- Conservar los desempates por identificador y el formato de respuesta. Las consultas existentes de una sola sentencia conservan su ejecución.

## Trade-offs

- Los listados de Lotes y partidas de Movimientos agrupan sus sentencias en una transacción corta. La consistencia se limita a esa respuesta.
