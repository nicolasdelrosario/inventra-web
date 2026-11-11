## Contexto

`dashboard-y-reportes` requiere omitir la métrica hasta definir su fórmula. Se aprueba mostrar una valoración interna (no contable) basada en los movimientos valorizados de Kardex.

## Decisiones de diseño

- Mantener saldo monetario en céntimos por variante y almacén. Entradas usan el costo unitario ingresado; salidas y ajustes negativos usan costo promedio ponderado del saldo inmediatamente anterior.
- Transferencias descargan costo promedio del almacén origen y lo agregan al destino con una transacción única.
- Para una salida parcial, asignar `roundHalfUp(valorAnterior * cantidad / cantidadAnterior)` como costo total; para liquidar todo el saldo, asignar exactamente su valor. El costo unitario mostrado es el costo total asignado dividido por cantidad, redondeado a céntimos.
- Impedir que cantidades disponibles o valor monetario del Kardex queden negativos. No admitir sobreventa ni inventar saldos monetarios para historial legado.
- Una fila con saldo positivo sin Kardex completo/valorizado hace que la valoración agregada se presente como incompleta; no se confunde desconocido con cero.
- Redondeo de importes a céntimos con `Math.round` (empate positivo hacia arriba); cantidad mantiene su entero actual. La granularidad es variante+almacén, independiente del lote; el saldo monetario por lote sigue el mismo costo transferido en sus movimientos.
- Revisar la especificación principal antes de exponer la métrica y validar autorización, aislamiento tenant y consistencia con stock/Kardex.

## Riesgos

La valoración es operativa, no contable. Los costos legados desconocidos permanecerán incompletos hasta que el stock llegue a cero o exista una regularización explícita; no se hará backfill automático.
