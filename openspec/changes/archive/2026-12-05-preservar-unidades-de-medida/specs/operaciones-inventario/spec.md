## ADDED Requirements

### Requirement: Conservación de unidades de medida asignadas

Una unidad de medida asignada a un producto MUST conservarse al solicitar su baja. La baja múltiple MUST validar toda la selección antes de eliminar y MUST ser atómica. Las nuevas asignaciones de producto MUST usar una unidad activa de la empresa. Una asignación previa SHALL conservarse al editar el producto sin cambiarla.

#### Scenario: Eliminar una unidad asignada

- **WHEN** la selección incluye una unidad asignada a un producto activo o inactivo
- **THEN** el servidor MUST conservar todas las unidades y asignaciones de la selección
- **AND** el diálogo SHALL explicar el conflicto e indicar cómo desactivar la unidad

#### Scenario: Asignar y eliminar de forma simultánea

- **WHEN** se guarda una asignación nueva mientras se solicita la baja de esa unidad
- **THEN** el servidor MUST conservar la unidad si confirma primero la asignación o MUST rechazar la asignación si confirma primero la baja

#### Scenario: Editar un producto con unidad inactiva

- **WHEN** un producto conserva una unidad que se desactivó después de asignarla
- **THEN** el formulario SHALL mostrar la unidad anterior y permitir conservarla, retirarla o reemplazarla por una activa
- **AND** el servidor MUST rechazar una asignación nueva a una unidad inactiva

#### Scenario: Guardar una unidad sin nombre o abreviación válidos

- **WHEN** el nombre o la abreviación queda vacío al recortar espacios, o coincide con una unidad existente de la empresa
- **THEN** el servidor SHALL impedir el guardado y la interfaz SHALL explicar qué dato debe corregirse

#### Scenario: Abrir una unidad después de cancelar otra edición

- **WHEN** se cancela un borrador de unidad y luego se edita otra fila
- **THEN** la hoja SHALL abrirse con los datos de la fila seleccionada y conservar las acciones visibles en móvil
- **AND** al cerrar la hoja SHALL quedar disponible la selección de filas mediante teclado y puntero
