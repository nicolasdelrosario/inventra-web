## Decisions

- Comparar los días UTC guardados, conforme al calendario de lotes. Una fecha ausente solo coincide con otra ausente.
- Comprobar las fechas con el lote de destino bloqueado, tanto si ya existía como si otra escritura lo creó mientras se preparaba el destino. La transacción actual revierte todos los efectos si encuentra un conflicto.
- Adquirir el bloqueo de referencia del producto antes de insertar un lote nuevo para seguir el mismo orden que las transferencias.
- Añadir el campo de referencia al conflicto que corresponde a ese dato. Los conflictos de lote usan el mensaje general anunciado por la hoja sin descartar el borrador.
