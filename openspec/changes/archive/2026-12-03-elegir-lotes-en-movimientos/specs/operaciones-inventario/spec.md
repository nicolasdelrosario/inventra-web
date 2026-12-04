## ADDED Requirements

### Requirement: Datos coherentes al cambiar de tipo de movimiento
Al cambiar de tipo, la hoja SHALL seleccionar su motivo predeterminado y descartar los almacenes que dejan de corresponder a la operación.

#### Scenario: Cambio de una entrada a una salida
- **WHEN** se elige una salida después de seleccionar un almacén destino para una entrada
- **THEN** la hoja SHALL seleccionar Venta como motivo predeterminado, pedir el almacén origen y omitir el destino anterior al registrar.

#### Scenario: Registro en pantalla estrecha
- **WHEN** se abre la hoja de movimientos en móvil
- **THEN** la hoja SHALL aprovechar el ancho de la pantalla para mostrar los controles, sin desplazamiento horizontal.
