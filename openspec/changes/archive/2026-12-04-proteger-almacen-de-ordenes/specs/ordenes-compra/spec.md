## ADDED Requirements

### Requirement: Preparación de órdenes históricas sin almacén de destino

El sistema SHALL exigir un almacén de destino existente de la empresa antes de registrar el envío. Si un borrador histórico carece de destino, el detalle SHALL explicar el requisito y permitir que un usuario con permiso de edición asigne un almacén antes de enviarlo.

#### Scenario: Enviar un borrador que perdió su almacén
- **WHEN** se intenta enviar un borrador sin almacén de destino
- **THEN** la orden SHALL permanecer en borrador y el sistema SHALL indicar que necesita un almacén de destino; al guardar un destino válido se podrá registrar el envío

#### Scenario: Recibir una orden histórica sin almacén
- **WHEN** una orden enviada o parcial carece de almacén y se intenta registrar una nueva recepción
- **THEN** el detalle SHALL mostrar el impedimento antes de capturar cantidades y el servidor SHALL rechazar el intento sin modificar orden ni inventario, después de verificar si la recepción ya estaba registrada
