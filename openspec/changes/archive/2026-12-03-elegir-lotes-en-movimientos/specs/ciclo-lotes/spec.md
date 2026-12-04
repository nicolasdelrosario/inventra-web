## ADDED Requirements

### Requirement: Selección de lotes en la hoja de movimientos
La hoja de movimientos SHALL ofrecer lotes de la posición seleccionada para los productos que los requieren. Las entradas SHALL exigir un lote. Las salidas y transferencias SHALL ofrecer asignación automática y selección explícita entre lotes de origen con saldo, identificando los vencidos.

#### Scenario: Entrada con un lote vacío
- **WHEN** un usuario autorizado selecciona producto, variante y almacén destino con un lote vacío
- **THEN** la hoja SHALL permitir elegir ese lote y registrar la entrada en existencias, lote y kardex.

#### Scenario: Cambio de posición
- **WHEN** cambia el producto, la variante o el almacén del que depende el lote
- **THEN** la hoja SHALL eliminar la selección previa y mostrar solo los lotes de la nueva posición.

#### Scenario: Opciones de otra empresa
- **WHEN** un usuario consulta la posición de otra empresa
- **THEN** el servidor SHALL devolver una lista vacía. Un usuario sin permiso de lectura de lotes SHALL recibir un rechazo.

### Requirement: Asignación automática junto a lotes explícitos
En salidas y transferencias que mezclan líneas automáticas y explícitas, el servicio SHALL descontar del saldo asignable las cantidades solicitadas explícitamente antes de aplicar FEFO/FIFO.

#### Scenario: Un lote elegido también es el primero por vencimiento
- **WHEN** una partida explícita consume un lote que también sería el primero para una partida automática, y otros lotes vigentes tienen saldo suficiente
- **THEN** el sistema SHALL conservar el lote elegido y asignar a la partida automática solo el saldo restante, independientemente del orden de las partidas.
