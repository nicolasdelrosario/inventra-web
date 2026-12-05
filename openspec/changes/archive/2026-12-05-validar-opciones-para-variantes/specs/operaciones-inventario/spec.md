## ADDED Requirements

### Requirement: Opciones con nombres y valores utilizables

El alta y la edición MUST validar el nombre después de recortar espacios y rechazar valores repetidos después de recortarlos. El alta MUST rechazar un valor vacío. La edición SHALL aceptar conservar un valor vacío de esa opción guardado anteriormente con su identidad y sus referencias. La API MUST verificar el permiso y la empresa antes de persistir cambios.

#### Scenario: Contenido vacío o repetido

- **WHEN** una persona intenta guardar un nombre compuesto por espacios o enviar valores nuevos vacíos o repetidos
- **THEN** la API SHALL rechazar la solicitud y SHALL conservar los datos anteriores. La hoja SHALL mostrar el error y permitir corregir el borrador.

#### Scenario: Nombre ya usado en el mismo producto

- **WHEN** el nombre recortado coincide con otra opción de ese producto
- **THEN** la API SHALL devolver HTTP 409. La hoja SHALL indicar que el nombre está en uso y conservar los datos ingresados.

#### Scenario: Editar una opción anterior que contiene un valor vacío

- **WHEN** la opción ya tiene un valor vacío, incluso si una variante lo usa
- **THEN** el listado y los formularios SHALL identificarlo y la persona SHALL poder guardar otros datos conservando ese valor y sus asociaciones.

#### Scenario: Generar con valores vacíos anteriores

- **WHEN** la configuración incluye valores vacíos ya guardados
- **THEN** la vista previa SHALL omitir esos valores e informar de la omisión. Si una opción queda sin valores utilizables, SHALL explicar dónde corregirla e impedir generar.
- **AND** una solicitud de generación colectiva que referencia un valor vacío SHALL rechazarse sin crear ninguna variante del lote.
