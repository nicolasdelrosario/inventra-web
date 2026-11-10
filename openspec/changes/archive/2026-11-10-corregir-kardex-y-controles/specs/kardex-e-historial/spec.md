# Spec Delta

## ADDED Requirements

### Requirement: Lectura fiel de cantidades e importes
El historial MUST mostrar y exportar las cantidades y los importes registrados para cada evento autorizado, sin sustituir valores existentes por ausencia ni recalcularlos.

#### Scenario: Entrada con costo registrado
- **WHEN** una persona autorizada consulta o exporta un evento de entrada con cantidad, saldo y costo total registrados
- **THEN** la tabla y la exportación muestran esos valores del evento correspondiente, respetando el tenant activo y la representación monetaria existente

#### Scenario: Valor ausente o cero
- **WHEN** un valor registrado es cero o está ausente
- **THEN** la interfaz distingue el cero de la ausencia sin inventar importes
