## Context

La hoja de transferencia ya limita las unidades por cantidad sin reservar y por los lotes vigentes. La columna de la tabla tiene el identificador `available`, que también identifica el campo en el CSV.

## Goals / Non-Goals

Hacer coincidir tabla, orden y exportación con el saldo que consulta la hoja. Se conservan la cantidad física, la reserva y la validación transaccional de las transferencias.

## Decisions

- Reusar la expresión SQL del saldo transferible en la consulta puntual y en el listado. Correlacionar el saldo de lotes por empresa, producto, variante y almacén con la condición existente de vigencia.
- Proyectar el valor como `available` en el listado para conservar el identificador de la columna y del CSV. Ordenar esa proyección antes de limitar resultados.
- Mostrar cero transferible cuando una fila histórica carece de alguna referencia válida de su empresa. La consulta puntual sigue rechazando esa posición.

## Risks / Trade-offs

Ordenar por saldo transferible requiere calcular ese saldo antes de paginar. La consulta de lotes usa la clave de la posición y los índices existentes.
