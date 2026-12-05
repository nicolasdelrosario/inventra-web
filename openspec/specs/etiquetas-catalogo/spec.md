# etiquetas-catalogo Specification

## Purpose
Permite clasificar productos y categorías con etiquetas de su empresa y conservar las asociaciones existentes al editar, desactivar o retirar una etiqueta.

## Requirements

### Requirement: Conservación de asociaciones de etiquetas

Una asignación nueva MUST usar una etiqueta activa de la empresa. Una etiqueta desactivada SHALL seguir visible y se podrá retirar de las asociaciones existentes. Omitir las etiquetas al editar una entidad SHALL conservar sus asociaciones. Enviar una lista vacía o un valor nulo SHALL retirarlas.

#### Scenario: Guardar un producto o categoría sin cambiar las etiquetas

- **WHEN** una edición omite las etiquetas o conserva una asignación histórica
- **THEN** el sistema SHALL guardar la edición manteniendo las asociaciones correspondientes

#### Scenario: Elegir etiquetas desde el formulario

- **WHEN** una persona autorizada abre el selector
- **THEN** podrá buscar y agregar etiquetas activas de la empresa. Las etiquetas previamente asignadas seguirán visibles, incluidas las inactivas, y se podrán quitar de forma explícita

#### Scenario: Intentar una nueva asociación a una etiqueta inactiva o ajena

- **WHEN** se intenta asignar una etiqueta inactiva, inexistente o de otra empresa
- **THEN** el servidor MUST rechazar la edición completa sin modificar las asociaciones

### Requirement: Baja atómica de etiquetas del catálogo

La API MUST exigir permiso de gestión y validar toda la selección dentro de la empresa antes de eliminar. Si alguna etiqueta tiene una asociación vigente, MUST conservar todas las etiquetas de la selección.

#### Scenario: Eliminar una selección con una etiqueta asignada

- **WHEN** una etiqueta de la selección está asignada a un producto o categoría existente
- **THEN** el usuario verá por qué se conservó la selección y cómo desactivar la etiqueta

#### Scenario: Asociar y eliminar la misma etiqueta en paralelo

- **WHEN** el registro de una asociación y la baja de su etiqueta compiten
- **THEN** el resultado deberá conservar la asociación y la etiqueta o confirmar la baja y rechazar la asociación

### Requirement: Edición accesible de etiquetas

El nombre MUST contener texto al recortar espacios. Un color nuevo MUST proceder de la paleta. La hoja SHALL identificar el registro, enfocar el primer campo inválido y devolver el foco a la acción de la fila al cerrarla.

#### Scenario: Corregir el nombre de una etiqueta

- **WHEN** se envía un nombre vacío o compuesto por espacios
- **THEN** la hoja SHALL conservar los datos del formulario y enfocar el nombre con su mensaje

#### Scenario: Editar una etiqueta con un color histórico

- **WHEN** se edita una etiqueta cuyo color ya no figura en la paleta
- **THEN** se podrá guardar el resto de los datos y conservar el color anterior o elegir uno válido de la paleta

### Requirement: Recuperación de búsquedas de etiquetas

El selector de etiquetas de productos y categorías SHALL distinguir carga, error y ausencia de coincidencias. Durante un fallo SHALL mantener el texto de búsqueda y las asociaciones locales.

#### Scenario: Fallo al buscar etiquetas activas

- **WHEN** falla la consulta de etiquetas mientras el selector está abierto
- **THEN** el selector SHALL mostrar el error y ofrecer reintentar con la misma búsqueda. Al activar el reintento SHALL devolver el foco al buscador y mostrar el estado de carga hasta que termine la consulta.

#### Scenario: Abrir el selector justo después de abrir la edición de categoría

- **WHEN** la persona abre la edición desde el menú de fila y navega al selector de etiquetas
- **THEN** el cierre del menú de fila MUST mantener el foco dentro de la hoja y permitir continuar con el selector.
