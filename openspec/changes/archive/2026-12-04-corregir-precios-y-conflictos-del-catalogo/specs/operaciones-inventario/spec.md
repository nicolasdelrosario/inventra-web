# Spec Delta

## ADDED Requirements

### Requirement: Captura de precios y códigos del catálogo

Los formularios de productos y variantes SHALL aceptar precios positivos en soles con hasta dos decimales y enviarlos en céntimos enteros dentro del rango admitido. El servidor SHALL rechazar nombres o SKU vacíos después de recortar espacios. El código de barras del producto SHALL poder eliminarse al guardarlo vacío.

#### Scenario: Precio válido escrito con coma o punto

- **WHEN** una persona crea o edita un producto o variante con un importe válido como 12,50 o 12.50
- **THEN** el servicio SHALL guardar 1250 céntimos y el formulario de edición SHALL mostrar el importe en soles

#### Scenario: Importe inválido

- **WHEN** la persona ingresa más de dos decimales, un precio no positivo o un precio fuera de rango
- **THEN** el formulario SHALL identificar el campo, conservar el resto del borrador y permitir la corrección

#### Scenario: Código de barras opcional

- **WHEN** se guarda un producto con el código de barras explícitamente vacío
- **THEN** se SHALL guardar sin código de barras; una actualización que omite el campo conserva el valor previo

### Requirement: Conflictos recuperables al guardar el catálogo

El servidor SHALL responder con conflicto cuando un SKU o código de barras infrinja su restricción de unicidad en la empresa. Los formularios SHALL mostrar el mensaje y conservar los valores editables. Las escrituras y la auditoría asociada SHALL conservar su atomicidad.

#### Scenario: SKU o código duplicado

- **WHEN** se crea o edita un registro cuyo código ya se usa dentro del alcance de la restricción
- **THEN** el servidor SHALL devolver 409 y conservar los registros previos; la persona podrá corregir el código y volver a guardar

#### Scenario: Variante duplicada dentro de un grupo

- **WHEN** un grupo de variantes contiene un SKU que entra en conflicto
- **THEN** el servidor SHALL rechazar el grupo completo sin guardar las variantes previas del mismo intento

#### Scenario: Código utilizado en otra empresa

- **WHEN** solo otro tenant utiliza el mismo código
- **THEN** el servidor SHALL permitir el guardado si los demás datos son válidos, sin revelar información de la otra empresa
