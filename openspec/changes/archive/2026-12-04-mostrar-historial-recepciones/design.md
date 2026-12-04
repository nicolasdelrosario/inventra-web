## Context

Cada recepción confirmada tiene un registro con su fecha, movimiento de inventario y partidas con cantidades y lotes. El detalle ya carga los nombres de las partidas de la orden.

## Decisions

- Consultar las recepciones por orden y empresa, con páginas de 20 entradas y un orden estable por fecha e identificador. Cargar las partidas de las recepciones de la página.
- Reutilizar las partidas del detalle para rotular cada cantidad. Mostrar el lote con permiso de lectura de lotes y enlazar el movimiento con permiso de lectura de movimientos.
- Presentar el historial como una lista de entregas debajo del formulario de recepción. Apilar la fecha y las acciones cuando el ancho lo requiera.
