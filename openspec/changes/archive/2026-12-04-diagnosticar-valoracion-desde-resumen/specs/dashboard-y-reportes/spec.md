## ADDED Requirements

### Requirement: Respaldo del total en el último asiento de cada posición

La valoración interna SHALL usar el último asiento con secuencia de cada posición con saldo positivo. El asiento SHALL coincidir con la secuencia y la cantidad del stock y tener un saldo monetario positivo antes de incluirse en un total completo.

#### Scenario: La secuencia de stock quedó atrasada
- **WHEN** la secuencia de stock apunta a un asiento anterior, incluso si su cantidad y valor permitirían calcular un importe
- **THEN** el resumen SHALL mostrar la valoración incompleta. Para roles con permiso de lectura de Kardex SHALL ofrecer el enlace al diagnóstico de sus posiciones
