## Contexto

`ciclo-lotes` exige lote explícito y prohíbe selección automática. La decisión aprobada reemplaza esa regla solo para salidas y transferencias sin lote explícito.

## Decisiones de diseño

- Las entradas siguen requiriendo lote explícito. En salida/transferencia, una línea sin lote se asigna automáticamente; las líneas explícitas conservan el lote elegido.
- FEFO: lotes con vencimiento vigente por fecha ascendente; empate por `createdAt,id`. Lotes sin fecha van después y se ordenan FIFO por `createdAt,id`. Una fecha de vencimiento es válida durante ese día calendario en `America/Lima`; lotes vencidos no son elegibles automáticamente.
- Consumir múltiples lotes secuencialmente hasta completar cantidad; materializar cada fragmento como partida separada para preservar `lotId`, costo y Kardex.
- Bloquear filas de stock de variante/almacén y los lotes candidatos con `FOR UPDATE` en orden determinista. Selección y débitos/créditos permanecen en la transacción ya existente; falta elegible suficiente produce error y rollback completo.
- La UI informa al usuario del algoritmo y de asignación múltiple. El servidor valida tenant/producto/variante/almacén y permiso antes de la transacción; la selección automática no relaja autorización.

## Riesgos

Transferencias requieren crear/usar una fila del mismo lote en destino para cada fragmento. Se preservan fecha y número, con cantidad inicial únicamente del primer ingreso histórico conforme a las reglas de lotes.
