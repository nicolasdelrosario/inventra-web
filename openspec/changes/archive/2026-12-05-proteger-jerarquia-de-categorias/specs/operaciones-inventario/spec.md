## ADDED Requirements

### Requirement: Integridad y edición de la jerarquía de categorías

Una asignación nueva de categoría padre MUST corresponder a una categoría activa de la misma empresa con una cadena que llegue a una raíz. La asignación MUST impedir ciclos incluso en ediciones simultáneas. Al editar, omitir el padre o las etiquetas SHALL conservar el valor guardado. Un padre nulo SHALL dejar la categoría sin padre y un arreglo vacío o un valor nulo de etiquetas SHALL retirar las asignaciones.

#### Scenario: Seleccionar una categoría padre

- **WHEN** se crea o se edita una categoría
- **THEN** el selector SHALL permitir elegir una categoría elegible o dejarla sin padre
- **AND** SHALL excluir la categoría editada y todas sus subcategorías, incluidas las que pasan por un ancestro intermedio inactivo

#### Scenario: Guardar una relación que formaría un ciclo

- **WHEN** una solicitud individual o dos solicitudes simultáneas intentan guardar un ciclo
- **THEN** el servidor MUST rechazar la operación que cerraría el ciclo sin persistir sus cambios

#### Scenario: Editar una categoría con una relación anterior no disponible

- **WHEN** el padre guardado está inactivo o pertenece a una jerarquía anterior inválida
- **THEN** la hoja SHALL indicar que esa relación ya no se puede elegir, permitir conservarla al editar otros campos y ofrecer una opción para corregirla

#### Scenario: Cambiar de fila después de cancelar

- **WHEN** se descarta una edición y se abre otra categoría
- **THEN** la hoja SHALL mostrar los datos de la nueva fila y mantener disponibles los controles de guardado y cancelación en móvil

#### Scenario: Validación y recuperación del guardado

- **WHEN** se envía un nombre que queda vacío después de recortar espacios o el servidor rechaza la asignación seleccionada
- **THEN** el sistema SHALL explicar qué debe corregirse y conservar los datos del formulario
