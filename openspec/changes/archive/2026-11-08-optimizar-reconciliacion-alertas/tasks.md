## 1. Comportamiento y cobertura

- [x] 1.1 Verificar las reglas puras de stock bajo y vencimiento con `tests/inventory-alert-rules.test.ts`: límites estrictos, cero, fechas UTC, inclusión del día 30 y acceso por roles autorizado. Resultado: 3 aprobadas, 0 fallidas.
- [x] 1.2 Añadir cobertura de aislamiento y concurrencia. `tests/inventory-alerts.integration.test.ts` crea dos empresas y lanza cuatro lecturas simultáneas, comprobando que no aparecen alertas duplicadas; PostgreSQL confirmó la prueba en 1.4.
- [x] 1.3 Añadir cobertura de estados de reconciliación, idempotencia y lectura personal. `tests/inventory-alerts.integration.test.ts` comprueba persistencia, resolución, reaparición con estado no leído y aislamiento de lectura por usuario; PostgreSQL confirmó la prueba en 1.4.
- [x] 1.4 Ejecutar `tests/inventory-alerts.integration.test.ts` con PostgreSQL 16 desechable para verificar en runtime las aserciones de 1.2 y 1.3. Resultado: 1 aprobada, 0 fallidas.

## 2. Optimización

- [x] 2.1 Sustituir consultas por condición por lecturas/escrituras agrupadas conservando la transacción y el advisory lock. `InventoryAlertsService.reconcile` lee condiciones y alertas existentes por conjuntos y resuelve, limpia lecturas e inserta/actualiza en lotes de 500; semántica confirmada en PostgreSQL en 1.4.
- [x] 2.2 Confirmar que las tres superficies siguen reconciliando en la lectura y que el dashboard muestra el total reconciliado solo para roles autorizados; verificar pruebas focalizadas del dashboard. `dashboard`, `alertas` y `configuracion/notificaciones` llaman `InventoryAlertsService.list`; `list` ejecuta `reconcile` antes de consultar alertas activas. El dashboard condiciona la lectura a `READ_ALERT` y `getVisibleAlertCount` cuenta esa lista solo cuando está autorizada; prueba DB-free en `tests/dashboard-alert-count.test.ts`.
- [x] 2.3 Comparar ambas implementaciones con un conjunto determinista de 100 productos activos con stock bajo. Candidatos: 100; consultas en `6997cfc^`: 206 en 124.21 ms; implementación agrupada `6997cfc`: 7 en 13.48 ms (una ejecución observada, no es objetivo de rendimiento).

## 3. Verificación

- [x] 3.1 Ejecutar pruebas focalizadas, lint y typecheck; resolver fallos atribuibles al cambio y registrar resultados. `node --import tsx --test tests/*.test.ts`: 75 pasaron, 19 omitidas por configuración externa y 0 fallidas; ESLint focalizado y `tsc --noEmit` pasaron.
