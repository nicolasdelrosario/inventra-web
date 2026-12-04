## ADDED Requirements

### Requirement: Acceso al stock del producto desde la alerta

Las superficies que muestran alertas de stock bajo SHALL ofrecer un enlace a todas las posiciones del producto dentro de la empresa activa. Control de stock SHALL identificar el alcance, mantenerlo en todos los modos de filtro, la paginación y el CSV completo, y ofrecer acceso al listado general. El destino SHALL requerir permiso de lectura de stock.

#### Scenario: Producto distribuido entre almacenes y variantes
- **WHEN** se abre el stock desde una alerta de un producto con varias posiciones
- **THEN** el listado SHALL mostrar sus posiciones autorizadas y SHALL excluir las de otros productos aunque se cambie el modo de filtro o se exporten todos los resultados

#### Scenario: Producto sin posiciones o enlace fuera de su alcance
- **WHEN** el producto carece de posiciones o se abre un enlace con un identificador inválido, inexistente o ajeno
- **THEN** el listado SHALL mostrar un estado vacío y ofrecer acceso al listado general sin revelar datos de otras empresas
