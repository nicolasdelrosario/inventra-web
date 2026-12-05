## ADDED Requirements

### Requirement: Alta de lote en una posición de stock

Una vista de lotes de una posición de stock SHALL ofrecer el alta con esa posición fija cuando el usuario tenga permisos para consultar la posición y crear lotes y la posición use seguimiento por lotes.

#### Scenario: Crear desde una posición autorizada

- **WHEN** la persona abre el alta en la posición visible de un producto con seguimiento por lotes
- **THEN** la hoja SHALL identificar el producto, la variante con su SKU y el almacén y usar esa posición sin pedir que la seleccione de nuevo
- **AND** al guardar, la vista SHALL conservar su alcance y mostrar el lote entre los resultados que coincidan con los filtros vigentes. El lote MUST iniciar con saldo cero y el stock y el Kardex MUST conservarse

#### Scenario: Contexto no apto para el alta

- **WHEN** se abre el alcance de un lote exacto o una posición inválida, ajena, sin seguimiento por lotes o sin los permisos requeridos
- **THEN** la vista MUST omitir el alta dentro de ese alcance y conservar el enlace al listado general. El alta general SHALL estar disponible para quienes tengan permiso de creación
