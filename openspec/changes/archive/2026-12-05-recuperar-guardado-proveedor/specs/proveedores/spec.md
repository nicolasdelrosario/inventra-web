## MODIFIED Requirements

### Requirement: Corrección de campos en la hoja de proveedor

Las acciones de la hoja SHALL permanecer accesibles mientras se desplazan los campos. Un envío inválido SHALL conservar los valores ingresados, asociar los mensajes a sus campos y enfocar el primer control que requiere corrección.

#### Scenario: Corregir el formulario después del envío

- **WHEN** se intenta enviar una hoja con uno o más campos inválidos
- **THEN** la hoja SHALL permanecer abierta con los valores ingresados, asociar el mensaje a cada campo inválido y enfocar el primero.

#### Scenario: El servidor rechaza un alta o una edición

- **WHEN** el servidor rechaza el guardado de un proveedor
- **THEN** la hoja SHALL conservar los datos y enfocar el error junto a las acciones para permitir la corrección o el reintento.

#### Scenario: La conexión se interrumpe durante el guardado

- **WHEN** el cliente queda sin respuesta del servidor
- **THEN** la hoja SHALL mantener los datos y comunicar que el resultado sigue pendiente de confirmación. En un alta, SHALL ofrecer volver al listado actualizado para comprobar si se creó el proveedor.
