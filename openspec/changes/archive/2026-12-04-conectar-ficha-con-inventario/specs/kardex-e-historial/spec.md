## ADDED Requirements

### Requirement: Acceso al Kardex del producto desde el catálogo

La ficha SHALL ofrecer el enlace al Kardex del producto a quien pueda leer el historial. El alcance de producto SHALL aplicarse junto con los demás filtros y límites de empresa a la tabla, la paginación y la exportación. La vista SHALL identificar el producto autorizado y permitir volver a la ficha si el usuario puede leerla.

#### Scenario: Cambiar de modo de filtro o exportar desde el historial del producto
- **WHEN** se abre el Kardex desde una ficha autorizada y se cambia de modo, página o se exportan los resultados
- **THEN** el historial SHALL incluir únicamente asientos del producto en su empresa, incluyendo los de origen y destino de sus transferencias

#### Scenario: Identificador inválido, inexistente o ajeno
- **WHEN** se consulta una ficha con un identificador inválido o se abre el historial con un alcance de producto inválido, inexistente o ajeno
- **THEN** la ficha SHALL responder como recurso no encontrado, y el historial SHALL quedar vacío sin revelar datos de otro producto o empresa
