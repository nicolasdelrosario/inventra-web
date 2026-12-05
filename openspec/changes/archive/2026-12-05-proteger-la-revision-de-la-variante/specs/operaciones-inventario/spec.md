## ADDED Requirements

### Requirement: Control de revisión al editar una variante

La hoja de edición de variantes SHALL guardar con la revisión que mostró al abrirse. La API MUST comprobar el permiso, la empresa y la revisión dentro de la operación de guardado. La edición directa y la sincronización de valores compartidos que cambie Estándar SHALL avanzar la revisión. La API SHALL conservar compatibilidad con solicitudes anteriores que omiten la revisión.

#### Scenario: Guardar dos ediciones de la misma revisión

- **WHEN** dos solicitudes autorizadas envían la misma revisión inicial para guardar datos u opciones de una variante de su empresa
- **THEN** la primera en adquirir el bloqueo SHALL poder aplicar sus datos y opciones y la otra SHALL recibir HTTP 409 sin revertirlos.

#### Scenario: Editar Estándar después de que cambien los precios del producto

- **WHEN** se guardan datos compartidos de Estándar desde el producto y un formulario de variante intenta guardar con una revisión anterior
- **THEN** el servidor SHALL rechazar ese guardado y conservar el SKU, los precios, las opciones y la identidad de la variante.

#### Scenario: Recuperar el formulario con el teclado

- **WHEN** la hoja recibe un conflicto de revisión
- **THEN** SHALL conservar los cambios del formulario, impedir reenviar esa revisión y ofrecer un enlace a la sección Variantes en otra pestaña. Si «Guardar» tiene el foco, el enlace SHALL recibirlo.
- **AND** a 320 px la hoja SHALL ocupar el ancho disponible y permitir leer el aviso y el enlace sin desplazamiento horizontal.
