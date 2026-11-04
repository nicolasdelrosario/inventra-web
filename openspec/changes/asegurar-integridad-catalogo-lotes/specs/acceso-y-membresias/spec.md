## ADDED Requirements

### Requirement: Integridad de valores de opciones de variantes
El sistema MUST impedir eliminar o modificar de forma que deje huérfana una variante cualquier valor de opción que esté referenciado por una variante. Cada variante MUST tener como máximo un valor para cada opción aplicable; una variante solo podrá asociar valores pertenecientes a opciones distintas y al producto correspondiente. Estas comprobaciones MUST aplicarse en el servidor y dentro del tenant activo.

#### Scenario: Eliminar valor referenciado
- **WHEN** un usuario autorizado intenta eliminar un valor de opción asociado a una o más variantes
- **THEN** el sistema rechaza la eliminación y conserva las asociaciones existentes

#### Scenario: Asociar dos valores de una opción a una variante
- **WHEN** se crea o actualiza una variante con más de un valor para la misma opción
- **THEN** el sistema rechaza la mutación y no persiste asociaciones parciales

#### Scenario: Referencia a opción de otro producto o tenant
- **WHEN** una mutación intenta asociar un valor de opción ajeno al producto o tenant activo
- **THEN** el sistema la rechaza sin cambiar la variante ni sus valores
