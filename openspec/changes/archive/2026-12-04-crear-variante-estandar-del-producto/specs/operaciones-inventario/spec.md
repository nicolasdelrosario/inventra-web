## ADDED Requirements

### Requirement: Alta de un producto sin variantes comerciales

El alta autorizada de un producto sin variantes comerciales SHALL crear una variante activa «Estándar» del mismo tenant, con el SKU y los precios registrados en ese momento. Producto, variante y auditoría SHALL confirmarse juntos. La variante SHALL estar disponible en inventario y compras cuando el producto esté activo.

#### Scenario: Crear un producto simple
- **WHEN** una persona con permiso de producto y variante crea un producto sin variantes comerciales
- **THEN** el alta SHALL guardar una sola variante Estándar sin opciones y la persona SHALL poder usarla en la primera entrada de inventario

#### Scenario: Crear un producto con variantes comerciales
- **WHEN** una persona autorizada elige que el producto tiene variantes comerciales
- **THEN** el alta SHALL guardar el producto y la ficha SHALL permitir configurar sus variantes comerciales

#### Scenario: SKU estándar ocupado
- **WHEN** el SKU de la variante estándar ya se usa en una variante de la misma empresa
- **THEN** el servidor SHALL devolver `409`, conservar el catálogo y la auditoría previos y permitir corregir el borrador. Un SKU que solo se usa en otra empresa SHALL seguir disponible

#### Scenario: Producto existente sin variantes activas
- **WHEN** un borrador de movimiento selecciona un producto que carece de variantes activas
- **THEN** la hoja SHALL ofrecer acceso a su ficha y permitir volver a consultar las opciones conservando el resto del borrador
