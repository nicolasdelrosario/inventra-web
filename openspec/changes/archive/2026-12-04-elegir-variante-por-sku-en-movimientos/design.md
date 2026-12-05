# Design

La hoja solicita el detalle de coincidencia por SKU al consultar opciones. El servicio usa los mismos filtros de empresa, actividad y almacén en la coincidencia y en la opción. Devuelve la variante cuando hay una sola coincidencia exacta dentro del producto. Una coincidencia parcial o ambigua ofrece el producto para selección manual.

La opción muestra el nombre y SKU de la variante antes de seleccionarla. La confirmación establece producto y variante y limpia lote y costo si cambió una referencia. Si la partida ya corresponde a la misma variante, conserva la edición. Las salidas y transferencias requieren un origen antes de abrir los selectores. El servidor conserva la validación de elegibilidad al registrar el movimiento.
