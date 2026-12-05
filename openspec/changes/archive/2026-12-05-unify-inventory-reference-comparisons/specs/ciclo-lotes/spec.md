## MODIFIED Requirements

### Requirement: Asignación automática junto a lotes explícitos
En salidas y transferencias que mezclan líneas automáticas y explícitas, el servicio SHALL descontar del saldo asignable las cantidades solicitadas explícitamente antes de aplicar FEFO/FIFO.

#### Scenario: Un lote elegido también es el primero por vencimiento
- **WHEN** una partida explícita consume un lote que también sería el primero para una partida automática, y otros lotes vigentes tienen saldo suficiente
- **THEN** el sistema SHALL conservar el lote elegido y asignar a la partida automática solo el saldo restante, independientemente del orden de las partidas.

#### Scenario: El mismo lote con otra escritura del UUID

- **WHEN** el UUID de un lote explícito usa mayúsculas y el lote también aparece entre las opciones automáticas
- **THEN** el servidor reservará primero la cantidad explícita y aplicará FEFO o FIFO al saldo restante de los lotes elegibles
