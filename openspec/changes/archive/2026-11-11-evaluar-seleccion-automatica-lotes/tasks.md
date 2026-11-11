## 1. Decisiones pendientes
- [x] 1.1 Aprobado para salidas y transferencias sin lote explícito; entradas siguen usando lote explícito. La UI indicará selección automática y su algoritmo.
- [x] 1.2 Elegido FEFO para lotes con vencimiento válido; lotes sin fecha se ordenan FIFO detrás de los fechados; vencidos se excluyen. Desempate `createdAt,id`; asignación puede dividir cantidad entre lotes consecutivos.
- [x] 1.3 Aprobado bloqueo estable de stock/lotes en la transacción existente; insuficiencia en lotes elegibles causa rollback sin cambios parciales.
- [x] 1.4 Aprobado reemplazar la prohibición de selección automática solo para salidas/transferencias sin lote; entradas mantienen lote explícito.
## 2. Implementación futura sujeta a aprobación
- [x] 2.1 Requisitos cubren tenant/variante/almacén, permiso de movimiento, bloqueo transaccional y consistencia de stock/lote/Kardex.
- [x] 2.2 Implementado con locks dentro de la transacción y rollback ante insuficiencia. Verificación: `pnpm exec eslint` sobre archivos afectados, `pnpm exec tsc --noEmit`, `pnpm build` y suite completa con DB de integración configurada (91 aprobadas, 19 omitidas, 0 fallidas); asignación FEFO/FIFO y fragmentación tienen pruebas unitarias.
- [x] 2.3 Integración PostgreSQL aislada `movements_lots_test`: FEFO, FIFO de lotes sin fecha, exclusión de vencidos, transferencia con conservación de valor, rollback por insuficiencia y dos salidas concurrentes sobre el mismo saldo. `TEST_MOVEMENTS_LOTS_DATABASE_URL=... node --import tsx --test tests/movements-lots.integration.test.ts`: 1 aprobada, 0 fallidas, 0 omitidas.
