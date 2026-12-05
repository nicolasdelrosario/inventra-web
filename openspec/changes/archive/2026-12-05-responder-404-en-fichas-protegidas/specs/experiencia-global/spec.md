## MODIFIED Requirements

### Requirement: Recuperación de un enlace de detalle no disponible

Los detalles de productos, proveedores, movimientos y órdenes de compra SHALL validar su identificador antes de consultar el registro y resolver su disponibilidad dentro de la empresa activa. Las comprobaciones de sesión, permiso y disponibilidad SHALL completarse antes de empezar a enviar el contenido de la ficha. Cuando el registro no esté disponible, el panel SHALL conservar la navegación y ofrecer un regreso directo a su listado.

#### Scenario: Identificador inválido, desconocido o de otra empresa

- **WHEN** una persona autorizada abre directamente una ficha con un identificador mal formado o un registro ausente en la empresa activa
- **THEN** la respuesta SHALL devolver HTTP 404, mostrar el encabezado de recuperación correspondiente y evitar revelar información del registro o de otra empresa

#### Scenario: Regresar a la tarea desde un enlace no disponible

- **WHEN** una persona abre una ficha no disponible en móvil o escritorio y activa el enlace de regreso con teclado o puntero
- **THEN** el panel SHALL abrir el listado del módulo dentro de la empresa activa

#### Scenario: Abrir un enlace sin el acceso requerido

- **WHEN** una persona sin sesión o sin el permiso de lectura abre una ficha con cualquier identificador
- **THEN** el panel SHALL aplicar los flujos existentes de acceso antes de consultar el registro
