## 1. Comportamiento y cobertura

- [x] 1.1 Verificar las reglas puras de stock bajo y vencimiento con `tests/inventory-alert-rules.test.ts`: límites estrictos, cero, fechas UTC, inclusión del día 30 y acceso por roles autorizado. Resultado: 3 aprobadas, 0 fallidas.
- [ ] 1.2 Añadir pruebas de aislamiento con dos tenants y de lecturas concurrentes; verificar que la reconciliación se serializa por empresa y que ninguna operación modifica alertas de otro tenant.
- [ ] 1.3 Añadir pruebas PostgreSQL de reconciliación para condiciones nuevas, persistentes, resueltas y reaparecidas; verificar idempotencia, unicidad activa y persistencia del estado de lectura por usuario.

## 2. Optimización

- [ ] 2.1 Sustituir consultas individuales por condición por lecturas/escrituras agrupadas o por conjuntos, conservando el bloqueo transaccional y verificando las pruebas de la tarea 1.
- [x] 2.2 Confirmar que las tres superficies siguen reconciliando en la lectura y que el dashboard muestra el total reconciliado solo para roles autorizados; verificar pruebas focalizadas del dashboard. `dashboard`, `alertas` y `configuracion/notificaciones` llaman `InventoryAlertsService.list`; `list` ejecuta `reconcile` antes de consultar alertas activas. El dashboard condiciona la lectura a `READ_ALERT` y `getVisibleAlertCount` cuenta esa lista solo cuando está autorizada; prueba DB-free en `tests/dashboard-alert-count.test.ts`.
- [ ] 2.3 Ejecutar comparación con datos deterministas de volumen documentado; registrar número de candidatos y consultas antes/después y duración observada sin convertirla en objetivo no medido.

## 3. Verificación

- [x] 3.1 Ejecutar pruebas focalizadas, lint y typecheck; resolver fallos atribuibles al cambio y registrar resultados. `node --import tsx --test tests/*.test.ts`: 75 pasaron, 19 omitidas por configuración externa y 0 fallidas; ESLint focalizado y `tsc --noEmit` pasaron.
