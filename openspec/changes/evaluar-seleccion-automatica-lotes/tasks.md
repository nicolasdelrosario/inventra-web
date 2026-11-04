## 1. Decisiones pendientes
- [ ] 1.1 Acordar alcance de movimientos elegibles y confirmación/visibilidad para la persona usuaria.
- [ ] 1.2 Resolver FIFO frente a FEFO, fechas faltantes/vencidas, desempates y lotes parcialmente disponibles.
- [ ] 1.3 Acordar concurrencia, transacción, bloqueo y comportamiento ante insuficiencia.
- [x] 1.4 Revisar expresamente y, solo con aprobación, modificar la prohibición vigente en la spec principal. La spec principal sigue exigiendo lote explícito y prohíbe selección automática; sin aprobación, la prohibición se conserva sin cambios.
## 2. Implementación futura sujeta a aprobación
- [ ] 2.1 Validar aislamiento tenant, permisos y consistencia atómica con stock/kardex.
- [ ] 2.2 Solo tras aprobación separada, implementar y ejecutar pnpm lint, pnpm typecheck y pruebas focalizadas existentes.
