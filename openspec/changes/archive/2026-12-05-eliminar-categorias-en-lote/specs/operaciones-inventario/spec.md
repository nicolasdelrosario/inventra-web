## ADDED Requirements

### Requirement: Baja atómica de categorías

La API MUST comprobar el permiso de baja y limitar la operación a la empresa activa. La baja múltiple SHALL eliminar la selección completa y limpiar sus asociaciones de etiquetas en una sola transacción bajo el bloqueo de jerarquía.

#### Scenario: Una categoría de la selección ya no está disponible

- **WHEN** falta al menos una categoría de la selección en la empresa activa
- **THEN** la API SHALL devolver `409` y conservar las demás categorías, sus relaciones y sus asociaciones. El diálogo SHALL anunciar el conflicto y ofrecer «Actualizar lista» para revisar las filas visibles que permanecen seleccionadas.

#### Scenario: Eliminar una categoría con relaciones

- **WHEN** se confirma la baja de una categoría que tiene productos o subcategorías
- **THEN** los productos SHALL conservarse sin esa categoría y las subcategorías conservadas SHALL pasar al nivel raíz. El diálogo SHALL explicar estas consecuencias antes de confirmar.

#### Scenario: Solicitudes de baja con categorías en común

- **WHEN** dos bajas en lote coinciden en una categoría de la misma empresa
- **THEN** una operación SHALL completar su selección y la otra SHALL rechazar la suya sin eliminar las filas restantes.
