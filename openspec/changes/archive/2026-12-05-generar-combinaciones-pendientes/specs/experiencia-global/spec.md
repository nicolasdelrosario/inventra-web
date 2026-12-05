## MODIFIED Requirements

### Requirement: Generación acotada y recuperable de variantes

La vista previa SHALL cargar al abrir el diálogo las combinaciones pendientes del producto de la empresa activa y comprobar su número antes de construir las filas. La generación colectiva SHALL aceptar de 1 a 100 variantes por solicitud y verificar sus referencias dentro de la empresa y el producto activos como una operación atómica. La consulta y la generación MUST verificar el permiso de crear variantes.

#### Scenario: Demasiadas combinaciones

- **WHEN** hay más de 100 combinaciones pendientes en el producto
- **THEN** la interfaz comunica el límite sin construir las filas y la API rechaza una tanda equivalente sin crear variantes

#### Scenario: Referencias válidas reutilizadas en varias variantes

- **WHEN** una tanda explícita contiene variantes que comparten valores de opción y cada variante tiene como máximo un valor de cada opción del producto
- **THEN** el servidor permite reutilizar esos valores y guarda todas las asociaciones de la tanda junto a las variantes

#### Scenario: Rechazo de referencias o SKU

- **WHEN** una variante tiene una referencia fuera de alcance, selecciona dos valores de una opción o entra en conflicto por SKU
- **THEN** la operación conserva el catálogo previo y, si se inició desde el diálogo, la interfaz muestra el error y conserva los SKU editados para reintentar

#### Scenario: Combinaciones que ya tienen variante

- **WHEN** un producto tiene variantes para parte o todas sus combinaciones, incluso con SKU editados o variantes inactivas
- **THEN** la vista previa SHALL omitir las combinaciones con esos mismos conjuntos de valores, aunque la variante quede fuera de la página o del filtro del listado
- **AND** si todas tienen variante, SHALL indicar que no quedan combinaciones pendientes

#### Scenario: Generaciones simultáneas

- **WHEN** otra sesión guarda una combinación pendiente o cambia las opciones de modo que las combinaciones enviadas ya no son válidas después de cargar la vista previa
- **THEN** el servidor SHALL rechazar la tanda anterior sin guardar ninguna fila. La interfaz SHALL ofrecer actualizar la vista previa y conservar los SKU editados de las combinaciones aún pendientes

#### Scenario: Vista previa no disponible

- **WHEN** falla la consulta de combinaciones pendientes
- **THEN** el diálogo SHALL informar del fallo y ofrecer reintentar la consulta antes de guardar
