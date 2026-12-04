## ADDED Requirements

### Requirement: Generación acotada y recuperable de variantes

La vista previa SHALL comprobar el tamaño antes de construir combinaciones. La generación colectiva SHALL aceptar de 1 a 100 variantes por solicitud y verificar sus referencias dentro de la empresa y el producto activos como una operación atómica.

#### Scenario: Demasiadas combinaciones

- **WHEN** las opciones del producto forman más de 100 combinaciones
- **THEN** la interfaz comunica el límite sin construir las filas y la API rechaza una tanda equivalente sin crear variantes

#### Scenario: Referencias válidas reutilizadas en varias variantes

- **WHEN** una tanda contiene variantes que comparten valores de opción y cada variante tiene como máximo un valor de cada opción del producto
- **THEN** el servidor permite reutilizar esos valores y guarda todas las asociaciones de la tanda junto a las variantes

#### Scenario: Rechazo de referencias o SKU

- **WHEN** una variante tiene una referencia fuera de alcance, selecciona dos valores de una opción o entra en conflicto por SKU
- **THEN** la operación conserva el catálogo previo y, si se inició desde el diálogo, la interfaz muestra el error y conserva los SKU editados para reintentar
