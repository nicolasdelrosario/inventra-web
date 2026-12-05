## Context

El reporte se construye por asiento de Kardex. Una transferencia puede usar filas de lote distintas para origen y destino. El detalle opera sobre las partidas del movimiento y ya recibe el nombre de variante.

## Goals / Non-Goals

- Hacer reconocible la partida desde el reporte hasta el documento y el historial.
- Mantener el orden de las columnas anteriores del reporte y sus filtros.

## Decisions

- Resolver el lote con el identificador del asiento, validando empresa, producto, variante y almacén en la misma consulta. Usar ese identificador junto con el movimiento para acotar la lectura del Kardex.
- Mostrar el lote debajo del almacén para conservar el ancho de lectura. Usar el estilo de identificadores del proyecto y reservar el enlace a quienes tienen acceso al historial.
- Recuperar el SKU mediante la relación de variante existente en las partidas y exponerlo como columna de tabla y CSV.

## Risks / Trade-offs

- Los vínculos históricos incoherentes dejan vacío el lote o el SKU correspondiente. El reporte conserva la fila para que la cantidad siga visible.
