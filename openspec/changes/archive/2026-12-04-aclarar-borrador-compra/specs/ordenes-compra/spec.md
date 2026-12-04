## ADDED Requirements

### Requirement: Referencias y costo claros en los borradores
El formulario de una nueva orden SHALL exigir la elección de proveedor, almacén y variante de cada partida. La elección de variante SHALL permitir buscar por producto, variante o SKU. El costo unitario SHALL mostrarse en soles en el formulario y el detalle, y SHALL conservarse como céntimos enteros en el servidor.

#### Scenario: Elegir referencias al preparar una orden
- **WHEN** se abre una nueva orden o se añade una partida
- **THEN** se SHALL pedir las referencias correspondientes antes de guardar, dejando en blanco las que aún no eligió la persona

#### Scenario: Encontrar una variante
- **WHEN** una persona busca un producto, variante o SKU en el selector de una partida
- **THEN** el selector SHALL mostrar las coincidencias y permitir elegir una opción por teclado o puntero, incluso en móvil

#### Scenario: Guardar o corregir un costo
- **WHEN** una persona ingresa un costo en soles válido, incluido cero, o un importe fuera del rango permitido
- **THEN** el costo válido SHALL convertirse a los céntimos exactos y el importe inválido SHALL mostrar un error junto al campo sin enviar el borrador

#### Scenario: Editar un borrador existente
- **WHEN** una persona abre un borrador para editarlo
- **THEN** el formulario SHALL cargar las referencias y el importe guardado en soles, preservando la validación del proveedor activo
