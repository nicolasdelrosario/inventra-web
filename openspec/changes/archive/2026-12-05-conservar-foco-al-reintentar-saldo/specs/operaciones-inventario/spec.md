## ADDED Requirements

### Requirement: Recuperación por teclado de la consulta de saldo

En ajustes, traslados y movimientos, la hoja SHALL conservar el borrador cuando falle una consulta de saldo y ofrecer reintentar.

#### Scenario: Reintentar la consulta con el teclado

- **WHEN** la persona activa «Reintentar consulta» después de un error de saldo
- **THEN** el foco SHALL pasar al mensaje de estado en la misma hoja. La hoja SHALL anunciar la carga y luego mostrar el saldo actualizado o el nuevo fallo.
