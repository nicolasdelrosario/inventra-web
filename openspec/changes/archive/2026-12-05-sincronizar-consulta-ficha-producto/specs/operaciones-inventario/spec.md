## MODIFIED Requirements

### Requirement: Saldos del producto en el catálogo

La ficha SHALL mostrar a las personas con permiso de lectura de stock las existencias físicas, reservadas y transferibles agregadas para las ubicaciones del producto en su empresa. El saldo transferible SHALL sumar la disponibilidad calculada por posición.

#### Scenario: Un producto tiene varias posiciones
- **WHEN** se consulta un producto con saldos en varias variantes o almacenes y algunas unidades están reservadas o en lotes vencidos
- **THEN** la ficha SHALL mostrar el total de cada saldo y enlazar a todas las posiciones de ese producto. La vista de stock SHALL identificar el producto y permitir volver a la ficha si el usuario tiene permiso, incluso si el producto está inactivo

#### Scenario: Ficha sin permiso de stock o sin posiciones
- **WHEN** se abre la ficha sin permiso de stock o se consulta un producto autorizado sin posiciones
- **THEN** la ficha SHALL omitir los saldos y su enlace para el primer caso y mostrar valores cero para el segundo

#### Scenario: Se confirma un cambio mientras la ficha consulta el producto
- **WHEN** otra operación confirma cambios en el producto, sus etiquetas, campos personalizados o saldos durante la lectura de la ficha
- **THEN** la cabecera, los detalles y los saldos autorizados SHALL corresponder a una misma instantánea. La siguiente consulta SHALL incorporar el cambio confirmado
