## ADDED Requirements

### Requirement: Disponibilidad por ítem en la hoja de movimientos

La hoja SHALL mostrar el saldo consultado junto a la cantidad de cada salida o transferencia con posición de origen completa. El cálculo MUST considerar el saldo físico sin reservas, las demás cantidades para la misma posición y, cuando corresponda, los límites de los lotes. La consulta MUST usar el alcance de empresa y los permisos de lectura existentes. La transacción de registro MUST comprobar el saldo vigente.

#### Scenario: Varias partidas para una posición

- **WHEN** dos o más ítems indican el mismo producto, variante y almacén origen
- **THEN** la hoja SHALL mostrar para cada uno el saldo restante después de las otras cantidades y avisar si la cantidad solicitada excede el límite. Las partidas de otras posiciones conservan su saldo propio.

#### Scenario: Lotes explícitos y asignación automática

- **WHEN** la posición está habilitada para lotes y se elige una asignación automática o un lote explícito
- **THEN** el cálculo SHALL limitar la asignación automática al saldo vigente, el lote explícito a su propio saldo y todas las partidas a las unidades sin reservar. Las partidas automáticas y las explícitas de lotes vigentes comparten el saldo vigente.

#### Scenario: Saldo desactualizado o consulta fallida

- **WHEN** el registro se rechaza o falla la consulta de saldo
- **THEN** la hoja SHALL conservar las selecciones y las cantidades. Después de un rechazo del registro, volverá a consultar la disponibilidad. Si una consulta falla, ofrecerá un reintento sin mostrar un saldo como si estuviera confirmado.
