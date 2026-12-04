## MODIFIED Requirements

### Requirement: Datos coherentes al cambiar de tipo de movimiento

Al cambiar de tipo, la hoja SHALL seleccionar su motivo predeterminado y descartar los almacenes que dejan de corresponder a la operación. Una entrada MUST registrar solo el almacén destino y una salida solo el almacén origen. Una transferencia MUST registrar ambos almacenes y deben ser distintos. La validación MUST ejecutarse en el servidor antes de modificar existencias, lotes, partidas o kardex.

#### Scenario: Cambio de una entrada a una salida

- **WHEN** se elige una salida después de seleccionar un almacén destino y capturar costos para una entrada
- **THEN** la hoja SHALL seleccionar Venta como motivo predeterminado, pedir el almacén origen y descartar el destino y los costos del borrador. El producto, la variante y la cantidad seguirán disponibles para registrar la salida.

#### Scenario: Transferencia incompleta o al mismo almacén

- **WHEN** se intenta registrar una transferencia con un almacén vacío o el mismo almacén en ambos roles
- **THEN** la hoja SHALL mostrar los errores junto a los campos, enfocar el primer almacén que requiere corrección y deshabilitar el almacén elegido en el selector opuesto. El servidor SHALL rechazar solicitudes con esa combinación sin escrituras.

#### Scenario: Entrada o salida con un almacén adicional

- **WHEN** una solicitud de entrada indica un origen o una solicitud de salida indica un destino
- **THEN** el servidor SHALL rechazar la operación y conservar los saldos y el historial.

#### Scenario: Registro en pantalla estrecha

- **WHEN** se abre la hoja de movimientos en móvil
- **THEN** la hoja SHALL aprovechar el ancho de la pantalla para mostrar los controles, sin desplazamiento horizontal.
