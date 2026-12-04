## ADDED Requirements

### Requirement: Alta de lotes desde una partida pendiente de recepción

Una partida pendiente con gestión por lotes SHALL ofrecer el alta a la persona con permiso de creación, fijando producto, variante y almacén de destino. Guardar el lote SHALL actualizar las opciones de recepción y conservar las cantidades ya ingresadas.

#### Scenario: Registrar un nuevo lote antes de recibir
- **WHEN** una persona autorizada guarda un lote desde una partida pendiente
- **THEN** la hoja SHALL permitir seleccionarlo para la recepción, conservar los demás datos del borrador y dejar la orden y las existencias intactas hasta registrar la recepción
