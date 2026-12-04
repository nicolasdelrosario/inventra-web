## ADDED Requirements

### Requirement: Historial de recepciones en el detalle de la orden
El detalle SHALL mostrar las recepciones confirmadas de la orden y empresa activas, de la más reciente a la más antigua, con fecha y cantidades por partida. Si el usuario tiene permiso de lectura de lotes, SHALL mostrar el lote registrado de cada partida. Si tiene permiso de lectura de movimientos, SHALL ofrecer un enlace al movimiento de inventario de la recepción.

#### Scenario: Consultar varias entregas de una orden
- **WHEN** una persona abre una orden con más de una recepción confirmada
- **THEN** la interfaz SHALL mostrar las entregas y las cantidades registradas en cada una, incluidos los repartos por lote autorizados

#### Scenario: Consultar una orden con muchas recepciones
- **WHEN** las recepciones no caben en una página del historial
- **THEN** la interfaz SHALL permitir navegar a las entregas anteriores y volver a las recientes

#### Scenario: Confirmar el resultado de un reintento
- **WHEN** se confirma el reintento de una recepción que ya se registró
- **THEN** el historial SHALL mostrar una sola entrada para esa recepción
