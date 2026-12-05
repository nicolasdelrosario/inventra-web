## ADDED Requirements

### Requirement: Revisión de cantidades recuperadas ante cambios en las partidas

Si la orden aún admite recepciones, la interfaz SHALL conservar visibles las cantidades editadas de una recepción rechazada y actualizar el saldo y los lotes. Un nuevo envío MUST quedar bloqueado mientras se actualiza la orden o una cantidad indicada corresponda a una partida que ya no pueda recibirla.

#### Scenario: Se completa una partida en paralelo

- **WHEN** se recupera una recepción y otra sesión ya completó una de sus partidas
- **THEN** el formulario SHALL mostrar el saldo cero y la cantidad recuperada, e indicar que debe dejarla en cero para continuar con las otras partidas

#### Scenario: Se retira el último lote elegible

- **WHEN** una partida conserva una cantidad recuperada pero pierde su último lote elegible
- **THEN** el formulario SHALL mantener esa cantidad visible, explicar la falta de lotes y permitir elegir un lote si vuelve a haber opciones o dejar la cantidad en cero
- **AND** el servidor SHALL validar el lote y la cantidad en el siguiente envío con una clave nueva

#### Scenario: Se solicita recibir una partida histórica sin variante

- **WHEN** una solicitud autorizada de la empresa sin recepción previa indica una partida que carece de variante asignada
- **THEN** el servidor SHALL devolver un conflicto recuperable y conservar la orden, las existencias, los lotes y el kardex
- **AND** el formulario SHALL explicar el impedimento y permitir corregir el envío para las otras partidas
