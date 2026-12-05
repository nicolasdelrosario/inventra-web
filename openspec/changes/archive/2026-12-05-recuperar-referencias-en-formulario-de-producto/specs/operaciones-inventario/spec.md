## ADDED Requirements

### Requirement: Disponibilidad de categorías y unidades en el formulario de producto

Cada selector SHALL distinguir una lista pendiente, una lista fallida y una lista válida. Si una referencia guardada falta en la lista de opciones activas, el selector SHALL identificarla por su nombre cuando esté disponible.

#### Scenario: Fallo al cargar una lista de referencias

- **WHEN** falla la consulta de categorías o de unidades de medida
- **THEN** la hoja SHALL explicar el fallo junto al selector afectado, ofrecer reintentar solo esa consulta y conservar la referencia seleccionada y los demás cambios del producto.

#### Scenario: Guardar otros campos durante una consulta fallida

- **WHEN** una persona guarda el producto dejando intactas la categoría y la unidad
- **THEN** la hoja SHALL permitir el guardado con las referencias previas y las validaciones habituales.

#### Scenario: Categoría desactivada después de asignarla

- **WHEN** una categoría guardada queda fuera de la lista activa
- **THEN** la hoja SHALL mostrar la referencia guardada y permitir conservarla, retirarla o elegir una categoría ofrecida por el selector.
