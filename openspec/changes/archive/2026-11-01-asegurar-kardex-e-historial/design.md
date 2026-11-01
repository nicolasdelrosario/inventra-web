## Context

Ver `proposal.md` y `specs/kardex-e-historial/spec.md`. Las entradas kardex ordenan por `createdAt` solamente; la tabla usa referencias cascade hacia movimientos, partidas, productos/variantes/almacenes, y `SET NULL` para lotes. Los movimientos usan lock de stock antes de leer el saldo previo, por lo que no se atribuye concurrencia ordinaria como causa automática de corrupción.

## Goals / Non-Goals

**Goals:** Establecer secuencia estable y preservar trazabilidad histórica, especificando datos existentes como objeto de diagnóstico.

**Non-Goals:** Definir método de costeo, rehacer balances históricos o eliminar físicamente datos referenciados.

## Decisions

- Persistir una secuencia monotónica por clave de inventario (empresa, producto, variante y almacén) en un contador asociado al registro de stock. Cada modificación serializada MUST incrementar/asignar la secuencia dentro de la misma transacción que actualiza el saldo y escribe kardex. El lock de esa clave serializa varias partidas de la misma transacción y transacciones competidoras; guardar la secuencia en cada evento kardex y usarla como orden de cálculo e historial. Timestamp y UUID no determinan el orden de saldo. Se descarta UUID aleatorio, timestamp de transacción y desempate visual como fuente de verdad.
- Mantener cantidades y valores en enteros y céntimos respectivamente. No introducir FIFO/promedio ni inferir costo de salidas; la coherencia se aplica dentro del método de valoración vigente y cualquier política nueva queda pendiente de decisión de dominio.
- Mantener eventos anteriores con secuencia nula, sin retroasignación ni recálculo. Para una clave con eventos legados sin secuencia, rechazar eventos con costo positivo hasta que se apruebe un saldo monetario inicial; las secuencias solo comparan eventos de la misma clave y una vista multi-clave no debe presentarlas como orden global.
- Sustituir borrado cascade destructivo de entidades históricas por restricción de borrado cuando hay referencias o desactivación lógica donde ya existe `isActive`. Las migraciones deben revisar dependencias FK antes de alterar políticas.
- Implementar solo diagnóstico paginado y de solo lectura: eventos kardex sin secuencia, stock distinto del último saldo kardex secuenciado y, para productos con lotes, stock distinto de la suma de cantidades actuales de lotes. No agregar reconciliación ni escritura compensatoria; requieren decisión y aprobación en un cambio posterior.
- Depender de las operaciones transaccionales de `unificar-operaciones-inventario` y de la conservación de lotes de `asegurar-ciclo-lotes`; no duplicar las mismas reglas de entrada/salida.

## Risks / Trade-offs

- [Cambiar claves FK o acciones de borrado tiene impacto en producto/almacén] → Inventariar callers y referencias antes de migración, proteger datos con restricciones y probar migración reversible.
- [El orden histórico real previo no puede deducirse solo de timestamp o UUID] → Secuenciar únicamente eventos nuevos bajo lock por clave; dejar historial existente en diagnóstico hasta que un plan de migración sea aprobado, sin inventar secuencia pasada ni recomputar saldos destructivamente.
- [Balance guardado puede no coincidir con el orden canónico nuevo] → Diagnóstico previo y propuesta de reconciliación explícita, nunca corrección automática.

## Migration Plan

No consultar datos reales ni aplicar migraciones durante desarrollo. Preparar una migración aditiva que deje la secuencia de kardex histórica nula y no cambie balances; la auditoría de datos queda como gate de solo lectura previo al despliegue. Revisar y probar las restricciones FK de retención antes de aplicar la migración. Rollback debe conservar registros y no reescribir la historia.
