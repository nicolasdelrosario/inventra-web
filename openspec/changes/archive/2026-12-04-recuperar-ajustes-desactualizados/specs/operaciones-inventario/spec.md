## MODIFIED Requirements

### Requirement: Coordinación entre ajustes y movimientos

El sistema MUST adquirir los bloqueos de inventario en un orden común al ajustar y registrar movimientos. Los ajustes iniciados desde la interfaz MUST comprobar el saldo físico y reservado que la persona vio antes de registrar la diferencia.

#### Scenario: Ajuste y entrada concurrentes

- **WHEN** una entrada y un ajuste compiten por la misma posición y ambas solicitudes son válidas al ejecutarse
- **THEN** ambas operaciones MUST poder completarse en orden serial y dejar stock y kardex coherentes

#### Scenario: Cambió el saldo de referencia

- **WHEN** la cantidad física o reservada cambia después de abrir un ajuste
- **THEN** el servidor MUST rechazar el ajuste desactualizado como conflicto sin modificar el stock o kardex. La hoja MUST permitir consultar el nuevo saldo antes de volver a enviar.

#### Scenario: Revisar y conservar el ajuste

- **WHEN** la persona elige conservar su ajuste tras un cambio de saldo
- **THEN** la hoja SHALL conservar los valores editados, usar el saldo nuevo para los campos intactos y volver a validar el resultado. El envío MUST requerir confirmación sobre el nuevo saldo de referencia.

#### Scenario: Usar el saldo actualizado

- **WHEN** la persona decide cargar el saldo actual completo
- **THEN** la hoja SHALL sustituir ambas cantidades por los valores actuales y conservar la posición seleccionada.
