## ADDED Requirements

### Requirement: Coordinación entre ajustes y movimientos
El sistema MUST adquirir los bloqueos de inventario en un orden común al ajustar y registrar movimientos. Los ajustes iniciados desde la interfaz MUST comprobar el saldo físico y reservado que la persona vio antes de registrar la diferencia.

#### Scenario: Ajuste y entrada concurrentes
- **WHEN** una entrada y un ajuste compiten por la misma posición y ambas solicitudes son válidas al ejecutarse
- **THEN** ambas operaciones MUST poder completarse en orden serial y dejar stock y kardex coherentes

#### Scenario: Cambió el saldo de referencia
- **WHEN** la cantidad física o reservada cambia después de abrir un ajuste
- **THEN** el servidor MUST rechazar el ajuste desactualizado y la hoja MUST permitir consultar el nuevo saldo

### Requirement: Disponibilidad visible en transferencias
La hoja de transferencia MUST mostrar el saldo de origen disponible para la posición seleccionada, respetando reservas, lotes vigentes y ámbito de empresa. Si el servidor rechaza el registro, la hoja MUST anunciar el error y conservar los datos para su corrección.

#### Scenario: Transferencia con reservas o lotes vencidos
- **WHEN** se eligen producto, variante y almacén origen con reservas o lotes no elegibles
- **THEN** el formulario MUST mostrar el límite actual para una transferencia automática

#### Scenario: Solicitud con posición ajena
- **WHEN** la consulta de saldo recibe el producto, variante o almacén de otra empresa
- **THEN** el servidor MUST rechazar la consulta sin revelar ese saldo
