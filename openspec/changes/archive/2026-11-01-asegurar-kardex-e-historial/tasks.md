## 1. Orden y saldos

- [x] 1.1 Persistir contador monotónico por clave de inventario, incrementarlo bajo la misma sección serializada y transacción que actualiza stock, y guardar el valor en cada evento kardex; verificar que rollback revierte tanto secuencia como saldo.
- [x] 1.2 Aplicar secuencia como orden de cálculo e historial en todas las lecturas; probar varias partidas de una clave en una transacción y transacciones concurrentes cuyos timestamps difieran del orden de actualización, incluyendo balance de cada paso.
- [x] 1.3 Identificar registros históricos sin secuencia en lecturas mixtas y mantenerlos en diagnóstico; preparar migración aditiva sin fabricar secuencia pasada ni recomputar balances; verificar que la migración no modifica filas históricas.
- [x] 1.4 Verificar cálculo de balance cuantitativo e importes enteros en céntimos en entradas/salidas/transferencias sin agregar política FIFO o promedio; probar importes conocidos y ausencia de costo.

## 2. Retención e inspección histórica

- [x] 2.1 Auditar FKs y flujos de borrado en productos, variantes, almacenes y lotes; proteger referencias mediante restricción o desactivación y verificar que historial sobrevive a intentos de eliminación.
- [x] 2.2 Crear diagnóstico paginado y de solo lectura de discrepancias stock/lote/kardex y de historial sin secuencia; verificar que informar una discrepancia no produce escrituras. Reconciliación queda fuera de esta capacidad.
- [x] 2.3 Revisar autorización y tenant de consultas históricas y ejecutar `pnpm typecheck` y `pnpm lint`; verificar manualmente escenarios multiempresa y acceso, ya que no se halló suite focalizada existente.
