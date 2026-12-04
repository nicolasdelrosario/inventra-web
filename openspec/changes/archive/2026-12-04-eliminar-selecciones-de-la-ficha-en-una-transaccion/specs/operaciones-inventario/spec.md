# Spec Delta

## ADDED Requirements

### Requirement: Baja atómica de opciones y vínculos de proveedor

El sistema SHALL validar y procesar en una transacción cada selección de opciones o vínculos con proveedores. La operación SHALL respetar los permisos de la empresa. Ante una fila ausente, ajena o incompatible, SHALL conservar toda la selección y mostrar un error en la confirmación.

#### Scenario: Opción usada por una variante o con referencias incompatibles

- **WHEN** al menos una opción de la selección tiene valores usados por una variante o contiene referencias incompatibles con el alcance de empresa
- **THEN** se conservan todas las opciones y relaciones afectadas por la solicitud

#### Scenario: Variante concurrente con una baja de opciones

- **WHEN** la creación o edición de una variante usa un valor de una opción cuya baja se solicita al mismo tiempo
- **THEN** se conserva la opción si la escritura de la variante se completa primero; si la baja se completa primero, la variante con la referencia obsoleta se rechaza

#### Scenario: Valor usado en una referencia histórica

- **WHEN** se intenta retirar de una opción un valor que tiene una referencia histórica desde una variante
- **THEN** el sistema conserva el valor y su referencia, incluso si el respaldo histórico tiene un alcance de empresa incompatible

#### Scenario: Selección con un vínculo ajeno o que ya no existe

- **WHEN** el lote incluye un vínculo con proveedor fuera del alcance activo o que ya no existe
- **THEN** se conservan los demás vínculos y el diálogo muestra el error, sin anunciar una baja exitosa

#### Scenario: Retirar vínculos vigentes

- **WHEN** una cuenta autorizada retira una selección válida de vínculos con proveedores
- **THEN** la baja se aplica a las asociaciones y conserva los proveedores, las órdenes y el resto de los vínculos
