## ADDED Requirements

### Requirement: Edición parcial de metadatos del lote

La hoja SHALL enviar solo los metadatos editados del lote y representar el borrado explícito de una fecha con nulo. El servidor SHALL conservar los campos omitidos y validar el par de fechas resultante dentro de la empresa activa.

#### Scenario: Cambios compatibles en campos distintos

- **WHEN** la persona guarda un campo mientras otra edición ya actualizó otro campo del mismo lote
- **THEN** el servidor SHALL conservar el otro cambio junto con las cantidades y el historial del lote

#### Scenario: Cambio de fecha incompatible con la fecha vigente

- **WHEN** la fecha editada produciría un vencimiento anterior a la fabricación registrada
- **THEN** el servidor SHALL rechazar la escritura. La hoja SHALL conservar el borrador y mostrar la fecha registrada con la que entra en conflicto

#### Scenario: Quitar una fecha

- **WHEN** la persona borra una fecha previamente registrada
- **THEN** el servidor SHALL guardar esa fecha como ausente y conservar los demás metadatos omitidos
