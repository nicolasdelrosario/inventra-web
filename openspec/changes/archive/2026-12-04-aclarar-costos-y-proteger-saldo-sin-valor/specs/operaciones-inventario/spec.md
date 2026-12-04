## ADDED Requirements

### Requirement: Referencia explícita de costo en la hoja de entrada

La hoja de entrada SHALL ofrecer el costo unitario vigente del catálogo para cada variante que tenga un costo positivo. La opción SHALL copiar su importe en soles al campo editable cuando se activa.

#### Scenario: Cambiar o aplicar el costo
- **WHEN** se elige usar el costo de catálogo o se cambia de variante después de capturar un costo
- **THEN** la hoja SHALL copiar el costo exacto al elegir la acción y SHALL limpiar el valor al cambiar de variante, conservando la cantidad y las demás partidas
