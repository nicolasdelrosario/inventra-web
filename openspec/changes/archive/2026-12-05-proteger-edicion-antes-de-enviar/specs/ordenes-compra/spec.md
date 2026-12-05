## ADDED Requirements

### Requirement: Cambios locales antes de cambiar el estado del borrador

El detalle editable SHALL permitir registrar el envío o cancelar el borrador cuando los campos coincidan con la revisión guardada que muestra el detalle. Mientras se confirma una transición, el editor SHALL conservar los campos en solo lectura.

#### Scenario: El formulario tiene cambios locales

- **WHEN** la persona modifica el proveedor, el almacén, la fecha, las notas o las partidas sin guardar
- **THEN** el detalle SHALL indicar que puede guardar o descartar los cambios y bloquear el envío y la cancelación hasta resolverlos.

#### Scenario: Guardar o revertir los cambios

- **WHEN** se confirma el guardado de la revisión visible, se restauran los valores guardados de forma manual o se elige «Descartar cambios»
- **THEN** el detalle SHALL volver a permitir las transiciones autorizadas una vez que coincidan la revisión y los datos visibles. Al descartar, el foco SHALL volver al editor.

#### Scenario: Guardado en curso

- **WHEN** el formulario espera la respuesta del guardado o la actualización del detalle a la revisión guardada
- **THEN** el detalle SHALL mantener bloqueadas las transiciones hasta mostrar esa revisión.
