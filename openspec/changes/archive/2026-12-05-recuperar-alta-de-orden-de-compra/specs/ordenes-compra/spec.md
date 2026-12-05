## ADDED Requirements

### Requirement: Recuperar la creación de un borrador

El alta desde el formulario SHALL identificar cada envío con una clave de la empresa y el usuario. La orden, sus partidas, el número y el registro de la solicitud SHALL quedar confirmados en una sola transacción.

#### Scenario: Se pierde la respuesta después de crear la orden

- **WHEN** la respuesta del alta se pierde o llega sin confirmación válida
- **THEN** la página SHALL conservar el borrador para reintentar la misma solicitud. Si ya se guardó, el servidor SHALL confirmar la orden creada y el formulario abrirá su detalle

#### Scenario: Dos solicitudes de la misma empresa y usuario

- **WHEN** llegan solicitudes concurrentes con la misma clave y el mismo contenido validado
- **THEN** el servidor SHALL asignar un único número y guardar una sola orden con sus partidas

#### Scenario: Rechazo confirmado o clave reutilizada

- **WHEN** el servidor rechaza una solicitud nueva o recibe una clave asociada a otro contenido
- **THEN** el sistema SHALL conservar las órdenes existentes. Un rechazo confirmado de una solicitud nueva SHALL permitir corregir el borrador antes de volver a enviar
