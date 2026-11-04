## 1. Comportamiento y cobertura

- [x] 1.1 Verificar las reglas puras de stock bajo y vencimiento con `tests/inventory-alert-rules.test.ts`: límites estrictos, cero, fechas UTC, inclusión del día 30 y acceso por roles autorizado. Resultado: 3 aprobadas, 0 fallidas.
- [x] 1.2 Añadir cobertura de aislamiento y concurrencia. `tests/inventory-alerts.integration.test.ts` crea dos empresas y lanza cuatro lecturas simultáneas, comprobando que no aparecen alertas duplicadas; falta ejecutar la integración con PostgreSQL en 1.4.
- [x] 1.3 Añadir cobertura de estados de reconciliación, idempotencia y lectura personal. `tests/inventory-alerts.integration.test.ts` comprueba persistencia, resolución, reaparición con estado no leído y aislamiento de lectura por usuario; falta ejecutar la integración con PostgreSQL en 1.4.
- [ ] 1.4 Ejecutar `tests/inventory-alerts.integration.test.ts` con PostgreSQL desechable para verificar en runtime las aserciones de 1.2 y 1.3. La prueba omite su ejecución si `TEST_DATABASE_URL` no está configurada.

## 2. Optimización

- [x] 2.1 Sustituir consultas por condición por lecturas/escrituras agrupadas conservando la transacción y el advisory lock. `InventoryAlertsService.reconcile` lee condiciones y alertas existentes por conjuntos y resuelve, limpia lecturas e inserta/actualiza en lotes de 500; la verificación de semántica en PostgreSQL queda en 1.4.
- [x] 2.2 Confirmar que las tres superficies siguen reconciliando en la lectura y que el dashboard muestra el total reconciliado solo para roles autorizados; verificar pruebas focalizadas del dashboard. `dashboard`, `alertas` y `configuracion/notificaciones` llaman `InventoryAlertsService.list`; `list` ejecuta `reconcile` antes de consultar alertas activas. El dashboard condiciona la lectura a `READ_ALERT` y `getVisibleAlertCount` cuenta esa lista solo cuando está autorizada; prueba DB-free en `tests/dashboard-alert-count.test.ts`.
- [ ] 2.3 Ejecutar comparación con datos deterministas de volumen documentado; registrar número de candidatos y consultas antes/después y duración observada sin convertirla en objetivo no medido.

## 3. Verificación

- [x] 3.1 Ejecutar pruebas focalizadas, lint y typecheck; resolver fallos atribuibles al cambio y registrar resultados. `node --import tsx --test tests/*.test.ts`: 75 pasaron, 19 omitidas por configuración externa y 0 fallidas; ESLint focalizado y `tsc --noEmit` pasaron.
