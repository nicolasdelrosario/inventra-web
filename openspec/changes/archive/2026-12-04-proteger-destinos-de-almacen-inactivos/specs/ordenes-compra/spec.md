# Spec Delta

## ADDED Requirements

### Requirement: Almacén activo para preparar un borrador de compra

El servidor MUST exigir un almacén destino activo de la empresa para crear, editar o enviar un borrador de compra. La orden enviada SHALL conservar su destino y admitir recepciones según su estado y cantidades pendientes si el almacén se desactiva después del envío.

#### Scenario: Cambia el estado del almacén de un borrador
- **WHEN** se abre un borrador cuyo almacén destino está inactivo o se intenta guardar o enviar la orden con ese destino
- **THEN** el formulario SHALL mostrar la condición y permitir elegir un almacén activo. El servidor SHALL rechazar la operación con el destino inactivo sin cambiar orden ni partidas

#### Scenario: Recepción pendiente en el almacén asignado
- **WHEN** el almacén de una orden ya enviada o parcial se desactiva
- **THEN** el detalle SHALL conservar e identificar ese destino y el servidor SHALL permitir una recepción válida según la cantidad pendiente
