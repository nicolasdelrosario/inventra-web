## ADDED Requirements

### Requirement: Reconciliación al confirmar lecturas

El servicio SHALL reconciliar las condiciones de la empresa activa dentro de la transacción de lectura y bajo el bloqueo por empresa. La lectura SHALL afectar solo al usuario autorizado que ejecuta la acción.

#### Scenario: El inventario resuelve un aviso visible

- **WHEN** una persona intenta marcar un aviso visible cuya condición ya se resolvió desde que abrió la pantalla
- **THEN** el sistema SHALL guardar la reconciliación y devolver un conflicto sin registrar esa lectura. La interfaz SHALL anunciar el cambio y actualizar el listado y el contador

#### Scenario: Cambia el conjunto de alertas activas antes de la lectura colectiva

- **WHEN** se confirman todas las lecturas y las condiciones de inventario han cambiado desde que se abrió la pantalla
- **THEN** el sistema SHALL incluir todas las condiciones activas observadas, incluidas las nuevas, y excluir las resueltas. El estado de lectura de otras personas y empresas SHALL conservarse
