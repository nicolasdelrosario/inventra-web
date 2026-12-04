# proveedores Specification

## Purpose
Protege la continuidad de las relaciones de proveedores con el catálogo y las compras, y permite retirar de uso un proveedor dentro de su empresa.

## Requirements

### Requirement: Eliminación atómica de proveedores
El sistema SHALL eliminar una selección de proveedores en una sola operación autorizada de la empresa activa. Una referencia desde un producto o una orden SHALL impedir el borrado del proveedor y de toda la selección.

#### Scenario: Selección con un proveedor vinculado
- **WHEN** una persona intenta eliminar una selección con un proveedor vinculado a productos u órdenes
- **THEN** el sistema SHALL conservar todos los proveedores y vínculos, y la interfaz SHALL mantener la selección y orientar a desactivar el proveedor.

#### Scenario: Proveedor ajeno o inexistente
- **WHEN** la selección contiene un identificador ajeno o un proveedor que ya no existe
- **THEN** el sistema SHALL rechazar toda la selección sin revelar datos ajenos.

#### Scenario: Una relación compite con un borrado
- **WHEN** se intenta guardar una orden para un proveedor mientras se elimina ese proveedor
- **THEN** el resultado SHALL conservar una relación íntegra o completar el borrado sin la orden, manteniendo atómica cada operación.

### Requirement: Datos opcionales en la edición de proveedores
La hoja SHALL permitir guardar un proveedor sin RUC, contacto, correo o teléfono cuando estos datos se dejan vacíos. Si se indica un valor, el formulario SHALL mostrar los errores de validación correspondientes.

#### Scenario: Desactivar un proveedor sin RUC
- **WHEN** una persona edita y desactiva un proveedor cuyo RUC está vacío
- **THEN** la hoja SHALL permitir guardar el estado y conservar los vínculos del proveedor.
