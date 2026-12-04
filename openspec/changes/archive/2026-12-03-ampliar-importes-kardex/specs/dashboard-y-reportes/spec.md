## ADDED Requirements

### Requirement: Precisión de la valoración interna
El resumen MUST mostrar la suma exacta en céntimos de los saldos de una valoración interna completa y autorizada.

#### Scenario: Suma de saldos grandes
- **WHEN** la valoración interna está completa y la suma supera el rango seguro de JavaScript
- **THEN** el resumen MUST mostrar el importe total en soles con ambos decimales exactos
