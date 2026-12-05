## ADDED Requirements

### Requirement: Edición de los datos y el responsable de un almacén

El alta y la edición SHALL usar las mismas reglas de validación. El servidor SHALL exigir un nombre con contenido después de recortar espacios y SHALL interpretar los datos de ubicación vacíos como nulos. Una asignación nueva SHALL exigir una cuenta y una membresía activas de la misma empresa. Una asignación ya guardada SHALL poder mantenerse o retirarse cuando el responsable deje de estar disponible.

#### Scenario: Nombre vacío después de recortar espacios

- **WHEN** una persona intenta guardar un almacén con un nombre compuesto solo por espacios
- **THEN** el formulario SHALL anunciar el error junto al nombre y enfocar el campo
- **AND** el servidor SHALL rechazar una solicitud equivalente sin persistir cambios

#### Scenario: Editar con el responsable anterior no disponible

- **WHEN** una persona abre un almacén cuyo responsable guardado ya no reúne los requisitos
- **THEN** el formulario SHALL indicar que el responsable no está disponible y permitir guardar otros datos conservando, reemplazando o retirando la asignación
- **AND** el servidor SHALL rechazar una asignación nueva a ese responsable mientras siga inactivo

#### Scenario: El responsable seleccionado se desactiva antes de guardar

- **WHEN** el servidor rechaza una nueva asignación porque el responsable dejó de estar disponible
- **THEN** la hoja SHALL anunciar el rechazo y conservar el resto del borrador para corregirlo y reintentar

#### Scenario: Editar una fila distinta después de cancelar

- **WHEN** una persona descarta un borrador y abre la edición de otra fila
- **THEN** la hoja SHALL cargar los valores guardados del almacén seleccionado

#### Scenario: Edición en una pantalla estrecha

- **WHEN** la persona crea o edita un almacén en una pantalla estrecha
- **THEN** todos los campos SHALL tener etiquetas asociadas y las acciones principales SHALL permanecer disponibles al desplazar los campos
