## ADDED Requirements

### Requirement: Referencias verificadas para una valoración completa

Cada posición con saldo positivo evaluada para la valoración interna MUST pertenecer a la empresa activa y vincular un producto, una variante de ese producto y un almacén de la misma empresa. Un asiento con secuencia, cantidad e importe compatibles solo SHALL respaldar una posición cuyas referencias se puedan verificar.

#### Scenario: Un asiento coincide con una posición inconsistente

- **WHEN** una posición positiva vincula una referencia ajena o una variante de otro producto, aunque tenga un asiento coincidente
- **THEN** el Resumen SHALL mostrar «Valoración incompleta» y explicar que hay referencias por revisar. MUST omitir el total monetario hasta que quede respaldado.
