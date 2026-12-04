## ADDED Requirements

### Requirement: Vigencia del seguimiento por lotes en cambios y entradas

El servidor SHALL comprobar la configuración vigente antes de modificar el seguimiento por lotes o registrar una entrada. La edición de la configuración y las entradas SHALL serializarse por producto dentro de la empresa activa y conservar los saldos e historial cuando una operación se rechace.

#### Scenario: Desactivar con stock completamente asignado
- **WHEN** una persona autorizada desactiva el seguimiento de un producto con saldo de lote positivo aunque el stock coincida con el saldo de lotes
- **THEN** el servidor SHALL devolver `409`, conservar la configuración y los saldos, y la hoja SHALL presentar el motivo sin descartar el borrador

#### Scenario: Desactivar un producto con lotes agotados
- **WHEN** todos los lotes están sin saldo, su stock es compatible y la persona tiene permiso de edición
- **THEN** el servidor SHALL cambiar la configuración y conservar los lotes agotados y su historial

#### Scenario: Entrada preparada con seguimiento desactivado en otra sesión
- **WHEN** una entrada incluye un lote pero el producto ya se gestiona sin lotes
- **THEN** el servidor SHALL rechazar la entrada sin efectos y la hoja SHALL recuperar las opciones vigentes sin perder la cantidad indicada
