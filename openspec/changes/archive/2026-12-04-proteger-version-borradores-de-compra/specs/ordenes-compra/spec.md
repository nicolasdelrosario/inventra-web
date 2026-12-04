# Spec Delta

## ADDED Requirements

### Requirement: Protección de la versión revisada del borrador

El detalle SHALL leer cabecera y partidas en una instantánea coherente. El servidor MUST exigir la revisión consultada al editar, enviar o cancelar y comprobarla mientras la orden esté bloqueada. Una revisión obsoleta SHALL producir `409` sin cambiar la orden ni sus partidas. Una mutación exitosa SHALL avanzar la revisión.

#### Scenario: Dos guardados desde la misma revisión
- **WHEN** dos solicitudes válidas editan la misma revisión de un borrador
- **THEN** se aplica solo una y la otra recibe el conflicto. Las partidas guardadas y el inventario se conservan

#### Scenario: Envío o cancelación desde una versión anterior
- **WHEN** se confirma el envío o la cancelación de una revisión que cambió tras abrir el detalle o el diálogo
- **THEN** el servidor rechaza la transición y la persona puede abrir la versión guardada para revisarla antes de continuar

#### Scenario: Recuperación de una edición en conflicto
- **WHEN** el servidor rechaza el guardado por revisión obsoleta
- **THEN** el formulario conserva proveedor, almacén, fecha, notas y partidas editadas. La versión guardada se puede consultar en otra pestaña sin perder esos datos

#### Scenario: Revisión ausente o acceso ajeno
- **WHEN** una solicitud carece de revisión válida o intenta modificar una orden de otra empresa o con un rol sin permiso
- **THEN** el servidor MUST rechazarla sin modificar la orden ni revelar información de otra empresa
