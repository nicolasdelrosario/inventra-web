## ADDED Requirements

### Requirement: Validación de enteros y límites de precios y umbrales
El sistema MUST validar en el servidor que los precios expresados en céntimos y los umbrales de existencias sean enteros válidos dentro de límites explícitos del dominio. MUST rechazar fracciones, valores no numéricos, negativos cuando el dominio no los permita y valores superiores al límite; la validación MUST ser consistente en creación y actualización y no depender solo del cliente.

#### Scenario: Precio fraccionario o fuera de rango
- **WHEN** se crea o actualiza un precio que contiene fracción de céntimo, es negativo o supera el límite permitido
- **THEN** el sistema rechaza la mutación y conserva el precio previo

#### Scenario: Umbral fraccionario o fuera de rango
- **WHEN** se crea o actualiza un umbral de existencias que no es entero o está fuera de los límites permitidos
- **THEN** el sistema rechaza la mutación y conserva el umbral previo

#### Scenario: Valores enteros dentro de límites
- **WHEN** se envían precios y umbrales enteros comprendidos en sus límites permitidos
- **THEN** el sistema acepta la mutación si también se cumplen autorización y aislamiento por tenant
