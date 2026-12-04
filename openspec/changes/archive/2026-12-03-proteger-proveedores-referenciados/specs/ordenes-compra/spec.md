## ADDED Requirements

### Requirement: Proveedor activo en borradores de compra
El servidor SHALL exigir un proveedor activo de la empresa al crear, editar o enviar un borrador. Si el proveedor asignado se desactivó, el formulario SHALL permitir elegir uno activo y SHALL indicar por qué el borrador no se puede enviar todavía.

#### Scenario: Crear o enviar con proveedor inactivo
- **WHEN** una operación intenta crear un borrador, guardarlo o enviarlo con un proveedor inactivo
- **THEN** el servidor SHALL rechazarla sin cambiar la orden ni sus partidas.

#### Scenario: Sustituir un proveedor inactivo
- **WHEN** una persona edita un borrador cuyo proveedor fue desactivado
- **THEN** la hoja SHALL mostrar la condición y permitir guardar tras elegir un proveedor activo de la empresa.

#### Scenario: Desactivar después del envío
- **WHEN** el proveedor de una orden enviada se desactiva
- **THEN** la orden SHALL conservar el proveedor y admitir recepciones según su estado y cantidades pendientes.
