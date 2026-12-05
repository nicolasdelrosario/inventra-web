## MODIFIED Requirements

### Requirement: Historial de recepciones en el detalle de la orden
El detalle SHALL mostrar las recepciones confirmadas de la orden y empresa activas, de la más reciente a la más antigua, con fecha y cantidades por partida. SHALL mostrar el lote registrado con permiso de lectura de lotes y enlazar el movimiento de inventario de la recepción con permiso de lectura de movimientos. El estado, el saldo por partida, los lotes elegibles y la página del historial SHALL corresponder a la misma vista de los datos.

#### Scenario: Consultar varias entregas de una orden
- **WHEN** una persona abre una orden con más de una recepción confirmada
- **THEN** la interfaz SHALL mostrar las entregas y las cantidades registradas en cada una, incluidos los repartos por lote autorizados

#### Scenario: Consultar una orden con muchas recepciones
- **WHEN** las recepciones no caben en una página del historial
- **THEN** la interfaz SHALL permitir navegar a las entregas anteriores y volver a las recientes

#### Scenario: Confirmar el resultado de un reintento
- **WHEN** se confirma el reintento de una recepción que ya se registró
- **THEN** el historial SHALL mostrar una sola entrada para esa recepción

#### Scenario: Registrar una entrega mientras otra persona abre el detalle
- **WHEN** se confirma una recepción entre las consultas que cargan el detalle de esa orden
- **THEN** el detalle SHALL presentar un saldo, unas opciones de lote y un historial compatibles entre sí. La siguiente carga SHALL incorporar la entrega confirmada y su efecto en las partidas de la orden.

#### Scenario: Confirmar una recepción con el detalle abierto
- **WHEN** la hoja confirma una recepción mientras se consulta el detalle
- **THEN** el encabezado, las cantidades de las partidas, las opciones de lote y la página de historial SHALL actualizarse en la misma lectura. El foco SHALL permanecer en la confirmación.
