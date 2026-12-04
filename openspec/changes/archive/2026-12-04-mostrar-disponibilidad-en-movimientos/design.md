# Design

## Decisiones

- Consultar la posición con la API de stock existente cuando el ítem de salida o transferencia tiene origen, producto y variante. Reutilizar la consulta de lotes del selector para distinguir lotes vigentes de vencidos.
- Calcular el límite de cada ítem restando las demás cantidades del borrador para la misma posición. Las asignaciones automáticas y los lotes explícitos vigentes comparten el saldo vigente. Un lote explícito vencido consume saldo físico no reservado y su propio saldo.
- Mostrar el límite junto a la cantidad como referencia. La transacción del servidor sigue decidiendo qué se puede registrar bajo concurrencia. Si rechaza el movimiento, volver a consultar balances y opciones sin perder el borrador.
