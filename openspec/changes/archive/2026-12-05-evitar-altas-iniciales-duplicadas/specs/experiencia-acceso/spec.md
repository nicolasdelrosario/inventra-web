## MODIFIED Requirements

### Requirement: Recuperar la activación después de crear una empresa

El alta SHALL activar la empresa mediante la membresía recién creada y abrir su Resumen con una carga nueva. La confirmación de creación SHALL permanecer disponible si la activación falla. El alta inicial SHALL verificar dentro de la transacción que la cuenta aún no tenga una empresa disponible.

#### Scenario: Falla la activación después de guardar

- **WHEN** el alta se confirma y la activación falla
- **THEN** la interfaz SHALL identificar la empresa guardada, anunciar el error y permitir reintentar la activación de esa empresa sin repetir el alta

#### Scenario: Retomar tras recargar

- **WHEN** una cuenta autenticada sin empresa seleccionada abre de nuevo el alta y ya tiene una membresía activa
- **THEN** la interfaz SHALL continuar en el selector de sus empresas autorizadas

#### Scenario: Falla la creación

- **WHEN** el servidor rechaza el alta
- **THEN** el formulario SHALL conservar los datos y anunciar el error para que la persona pueda corregirlos y volver a enviarlos

#### Scenario: La respuesta se pierde después de guardar

- **WHEN** el navegador pierde la respuesta de creación y la persona vuelve a enviar el formulario
- **THEN** el sistema SHALL reconocer la empresa disponible de la cuenta autenticada y abrir el selector sin crear otra empresa ni otro registro de alta

#### Scenario: Dos solicitudes de alta inicial de la misma cuenta

- **WHEN** se reciben dos solicitudes válidas de alta inicial para una cuenta sin membresía activa
- **THEN** el servidor SHALL serializar las comprobaciones y guardar una sola empresa, una sola membresía y sus eventos de auditoría en una sola transacción
