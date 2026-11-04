## 1. Acuerdo de capacidades
- [ ] 1.1 Acordar casos de uso y diferencias entre PDF y Excel, campos, formato temporal y tratamiento de importes.
- [ ] 1.2 Acordar límites de filas, tamaño, tiempo, concurrencia, errores y estrategia de descarga/caducidad.
- [x] 1.3 Revisar autorización, aislamiento tenant y coherencia exacta con filtros/resultados. La página exige `VIEW_REPORTS`; la ruta de exportación vuelve a comprobar sesión y exige `VIEW_REPORTS` y `EXPORT_REPORTS`. Ambas validan referencias mediante `companyId` y consultan `getReportRows` con los mismos filtros; `tests/report-filters.test.ts` ya cubre referencia de otro tenant en página y CSV (la integración PostgreSQL sigue pendiente). La revisión detectó que parámetros repetidos se interpretaban distinto; `parseReportFilters` ahora usa el primer valor en ambas superficies, cubierto por prueba unitaria.
- [ ] 1.4 Revisar expresamente las specs principales y aprobar cualquier cambio de formatos antes de implementar.
## 2. Implementación futura sujeta a aprobación
- [ ] 2.1 Solo tras aprobación separada, implementar y ejecutar pnpm lint, pnpm typecheck y pruebas focalizadas existentes.
