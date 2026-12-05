## ADDED Requirements

### Requirement: Precio y plazo del proveedor de producto

El precio asociado SHALL mostrarse en soles y persistirse como céntimos enteros no negativos. El plazo SHALL expresarse en días enteros no negativos. Ambos datos SHALL admitir ausencia y respetar el rango de sus columnas. La API SHALL validar estas reglas para escrituras autorizadas de la empresa activa.

#### Scenario: Guardar un precio con decimales

- **WHEN** una persona escribe un precio en soles con hasta dos decimales en el alta o la edición
- **THEN** la hoja SHALL guardar los céntimos exactos y volver a mostrar ese importe en soles.

#### Scenario: Editar un vínculo con un precio ausente

- **WHEN** una persona cambia otro dato de un vínculo sin precio registrado
- **THEN** el precio SHALL seguir ausente. Un precio de cero SHALL mostrarse como un importe registrado.

#### Scenario: Omitir o borrar un campo opcional

- **WHEN** una solicitud de edición omite un campo opcional o lo envía como `null`
- **THEN** la API SHALL conservar el valor omitido o borrar el campo indicado con `null`.

#### Scenario: Corregir un valor inválido

- **WHEN** una persona envía un precio fraccionario en céntimos por API o un plazo que excede el rango de su columna
- **THEN** la solicitud MUST rechazarse y conservar los datos persistidos. La hoja SHALL presentar errores de formato y rango en sus campos al enviar.
