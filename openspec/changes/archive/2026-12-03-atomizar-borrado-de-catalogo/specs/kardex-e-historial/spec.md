## ADDED Requirements

### Requirement: Borrado atómico de selecciones de catálogo

El sistema MUST eliminar una selección de productos o de variantes como una sola operación autorizada de la empresa activa. MUST rechazar toda la selección si un registro está ausente, fuera de alcance o protegido por una referencia. La auditoría de cada producto eliminado MUST guardarse en la misma transacción. Si hay un conflicto de referencias, el diálogo MUST mantener la selección y orientar a la desactivación.

#### Scenario: Una fila está protegida

- **WHEN** la selección mezcla registros eliminables con un producto o variante que tiene una referencia protegida
- **THEN** el sistema conserva todos los registros y su historial, y el diálogo explica que pueden desactivar el registro protegido desde la edición

#### Scenario: Una fila es ajena o inexistente

- **WHEN** un usuario intenta eliminar una selección que incluye un registro de otra empresa o inexistente
- **THEN** el servidor rechaza toda la selección sin exponer datos ajenos

#### Scenario: Selección permitida

- **WHEN** una persona con permiso elimina una selección disponible de su empresa
- **THEN** el sistema elimina toda la selección y guarda un evento por cada producto eliminado
