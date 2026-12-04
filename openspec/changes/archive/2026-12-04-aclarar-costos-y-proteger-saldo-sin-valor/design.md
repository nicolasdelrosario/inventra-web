## Context

El Kardex calcula el total de una transferencia en céntimos exactos. El costo unitario para mostrarla puede redondearse a cero. La hoja de movimientos ya conoce el costo de la variante seleccionada.

## Decisions

- Validar el total explícito de la entrada de destino además del costo unitario. Un rechazo revierte el movimiento y ambos almacenes en la transacción existente.
- Informar si el saldo está en el origen o el destino y consultar el nombre del producto y la variante solo cuando se rechaza un saldo secuenciado. Para recepciones, comprobar la clave de idempotencia antes de señalar el rechazo definitivo.
- Convertir el precio de catálogo a soles al usar el botón. Conservar el control editable y limpiar su valor al cambiar de producto o variante para evitar aplicar el precio anterior a otra referencia.
