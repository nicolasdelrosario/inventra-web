## MODIFIED Requirements

### Requirement: Validación de enteros y límites de precios y umbrales

El servidor MUST validar que los precios en céntimos y los umbrales de stock sean enteros dentro de los límites del dominio al crear o actualizar. MUST rechazar fracciones, valores no numéricos, negativos fuera del dominio y valores por encima del límite. Un mínimo de cero desactiva la alerta de stock bajo. Un máximo de cero indica que está sin configurar. Un máximo positivo MUST ser igual o mayor que el mínimo.

#### Scenario: Precio fraccionario o fuera de rango
- **WHEN** se crea o actualiza un precio que contiene fracción de céntimo, es negativo o supera el límite permitido
- **THEN** el sistema rechaza la mutación y conserva el precio previo

#### Scenario: Umbral fraccionario o fuera de rango
- **WHEN** se crea o actualiza un umbral de existencias que no es entero o está fuera de los límites permitidos
- **THEN** el sistema rechaza la mutación y conserva el umbral previo

#### Scenario: Valores enteros dentro de límites
- **WHEN** se envían precios y umbrales enteros comprendidos en sus límites permitidos, con un rango coherente
- **THEN** el sistema acepta la mutación si también se cumplen autorización y aislamiento por tenant

#### Scenario: Crear o editar un producto sin máximo
- **WHEN** se guarda un producto con máximo de cero
- **THEN** el sistema SHALL aceptar el valor y la ficha SHALL indicar que el máximo está sin configurar

#### Scenario: Configurar un máximo por debajo del mínimo
- **WHEN** se intenta guardar un máximo positivo menor que el mínimo
- **THEN** el servidor SHALL rechazar el cambio y el formulario SHALL mostrar el error junto al máximo, conservar los campos y permitir corregir el rango

#### Scenario: Consultar el mínimo de un producto
- **WHEN** se configura el stock mínimo
- **THEN** el formulario SHALL explicar que el saldo físico total incluye todas las variantes y almacenes. La ficha SHALL indicar si la alerta de stock bajo está desactivada.
