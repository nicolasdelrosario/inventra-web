## ADDED Requirements

### Requirement: Costo de partida e importes aplicados

La tabla y su CSV SHALL distinguir el costo unitario guardado de la partida del costo unitario y total aplicados en el Kardex. Los importes aplicados MUST requerir permiso de lectura de Kardex y corresponder a un único asiento de origen en salidas y transferencias, o de destino en entradas. El servidor MUST conservar los importes exactos en céntimos y las valoraciones históricas.

#### Scenario: Transferencia con costo aplicado distinto del costo de partida

- **WHEN** se consulta una transferencia autorizada cuya partida tiene un costo guardado distinto del aplicado
- **THEN** la tabla y el CSV mostrarán ambos según sus etiquetas, y tomarán el importe total del asiento de origen una sola vez

#### Scenario: Costo ausente o cero

- **WHEN** se registra una partida sin costo unitario o con un costo unitario explícito de cero
- **THEN** la partida conservará respectivamente un valor ausente o un cero, y el Kardex mantendrá las reglas de valoración vigentes. El detalle y la exportación distinguirán ambos casos y conservarán el valor de las partidas anteriores

#### Scenario: Asiento ausente o ambiguo

- **WHEN** la partida no tiene un único asiento compatible con su empresa, referencias, posición y cantidad
- **THEN** la tabla y el CSV dejarán ausentes los importes aplicados y conservarán la partida

#### Scenario: Consulta de partidas sin permiso de Kardex

- **WHEN** una persona con acceso al detalle carece del permiso de lectura de Kardex
- **THEN** la interfaz y las exportaciones mostrarán su costo de partida y el servidor no entregará los importes aplicados
