## ADDED Requirements

### Requirement: Recuperar la activación después de crear una empresa

El alta SHALL activar la empresa mediante la membresía recién creada y abrir su Resumen con una carga nueva. La confirmación de creación SHALL permanecer disponible si la activación falla.

#### Scenario: Falla la activación después de guardar

- **WHEN** el alta se confirma y la activación falla
- **THEN** la interfaz SHALL identificar la empresa guardada, anunciar el error y permitir reintentar la activación de esa empresa sin repetir el alta

#### Scenario: Retomar tras recargar

- **WHEN** una cuenta autenticada sin empresa seleccionada abre de nuevo el alta y ya tiene una membresía activa
- **THEN** la interfaz SHALL continuar en el selector de sus empresas autorizadas

#### Scenario: Falla la creación

- **WHEN** el servidor rechaza el alta
- **THEN** el formulario SHALL conservar los datos y anunciar el error para que la persona pueda corregirlos y volver a enviarlos
