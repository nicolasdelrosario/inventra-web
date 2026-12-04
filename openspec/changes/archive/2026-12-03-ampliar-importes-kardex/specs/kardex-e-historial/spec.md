## ADDED Requirements

### Requirement: Precisión de importes y saldos grandes
El sistema MUST conservar el importe y saldo exactos en céntimos para movimientos con cantidades y costos unitarios válidos. Las consultas del kardex MUST representar enteros seguros de JavaScript como números y los importes mayores como cadenas decimales enteras. La tabla y la exportación MUST conservar cada céntimo.

#### Scenario: Importe superior al rango seguro de JavaScript
- **WHEN** una persona autorizada registra una entrada con cantidad y costo válidos cuyo producto supera el rango seguro de JavaScript
- **THEN** el sistema MUST registrar la entrada completa y devolver el importe y saldo exactos en las consultas autorizadas y en la exportación

#### Scenario: Transferencia parcial de stock valorizado
- **WHEN** se transfiere parte de un saldo de valor grande
- **THEN** el costo total de salida MUST coincidir con el de entrada en el destino y el valor combinado de ambos almacenes MUST conservarse

#### Scenario: Ampliación sobre historial existente
- **WHEN** se aplica la migración a una base con registros de kardex anteriores
- **THEN** todos los registros y sus importes MUST conservarse y los importes dentro del rango seguro MUST seguir devolviéndose como números
