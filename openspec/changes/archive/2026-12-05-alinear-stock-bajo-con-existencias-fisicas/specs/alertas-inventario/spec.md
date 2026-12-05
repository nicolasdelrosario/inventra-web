## ADDED Requirements

### Requirement: Posiciones válidas al evaluar stock bajo

El saldo físico usado para la alerta de stock bajo MUST incluir únicamente posiciones de la empresa activa cuya variante pertenezca al producto y cuyo almacén pertenezca a esa empresa. Una posición inválida MUST NOT afectar la detección ni la cantidad de la alerta.

#### Scenario: Una referencia incompleta ocultaba una falta de stock

- **WHEN** el saldo físico válido es inferior al mínimo de un producto activo aunque otras filas superen el umbral
- **THEN** la reconciliación SHALL activar o actualizar la alerta con el saldo válido, usando cero si no hay posiciones válidas.
