## MODIFIED Requirements

### Requirement: Reconciliación al confirmar lecturas

El servicio SHALL reconciliar las condiciones de la empresa activa dentro de la transacción de lectura y bajo el bloqueo por empresa. La lectura SHALL afectar solo al usuario autorizado que ejecuta la acción. La escritura SHALL verificar que la alerta todavía existe en la empresa y proteger su referencia hasta registrar la lectura.

#### Scenario: El inventario resuelve un aviso visible

- **WHEN** una persona intenta marcar un aviso visible cuya condición ya se resolvió desde que abrió la pantalla
- **THEN** el sistema SHALL guardar la reconciliación y devolver un conflicto sin registrar esa lectura. La interfaz SHALL anunciar el cambio y actualizar el listado y el contador

#### Scenario: Se elimina el producto o el lote del aviso visible

- **WHEN** se confirma la eliminación de la alerta antes de que el sistema pueda registrar su lectura individual
- **THEN** el servidor SHALL devolver HTTP 409 sin registrar la lectura. La interfaz SHALL anunciar el cambio, actualizar el listado y el contador, y dejar el foco en el filtro activo o el listado si la acción todavía tenía el foco.
- **AND** si la alerta está ausente en la empresa activa, la respuesta SHALL ser la misma aunque exista en otra empresa.

#### Scenario: Cambia el conjunto de alertas activas antes de la lectura colectiva

- **WHEN** se confirman todas las lecturas y las condiciones de inventario han cambiado desde que se abrió la pantalla
- **THEN** el sistema SHALL incluir todas las condiciones activas observadas, incluidas las nuevas, y excluir las resueltas. El estado de lectura de otras personas y empresas SHALL conservarse

#### Scenario: Se elimina un aviso al guardar todas las lecturas

- **WHEN** otra operación confirma la eliminación de una alerta antes de que la lectura colectiva obtenga el bloqueo de esa referencia
- **THEN** el servicio SHALL omitir el aviso retirado y registrar la lectura de las demás alertas que sigan vigentes para la persona autorizada.
