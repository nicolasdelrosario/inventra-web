## ADDED Requirements

### Requirement: Selección automática de lote pendiente de aprobación
El sistema MUST NOT seleccionar automáticamente lotes mientras no exista aprobación expresa y revisión de la especificación vigente que hoy lo prohíbe. Este delta no cambia ese comportamiento. Una política futura SHALL definir si aplica FIFO, FEFO u otra; ninguna queda elegida aquí.

#### Scenario: Selección no aprobada
- **WHEN** se intenta una operación que requiere lote sin lote indicado y no existe política aprobada
- **THEN** el sistema SHALL conservar el rechazo actual y no SHALL seleccionar lote.

#### Scenario: Tenant y permisos
- **WHEN** se evalúa una futura selección automática con usuario no autorizado o lotes de otro tenant
- **THEN** cualquier diseño SHALL denegar la acción o excluir referencias ajenas sin revelar información.

#### Scenario: FIFO frente a FEFO
- **WHEN** se acuerda una política futura
- **THEN** debe decidirse expresamente FIFO o FEFO, precedencia de fechas, lotes vencidos/sin fecha y desempate; esta propuesta no fija regla.

#### Scenario: Saldo concurrente
- **WHEN** dos operaciones concurrentes compiten por el mismo saldo de lote
- **THEN** la evaluación SHALL determinar una estrategia transaccional/locking que impida sobregiro y preserve atómicamente stock, lotes y kardex antes de cualquier aprobación.
