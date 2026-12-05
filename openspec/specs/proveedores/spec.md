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

### Requirement: Ficha de lectura de proveedores

El listado SHALL enlazar con una ficha que identifique al proveedor, su estado y sus datos registrados. La ficha SHALL ofrecer los adjuntos históricos autorizados. La consulta SHALL exigir `READ_SUPPLIER` y limitarse a la empresa activa, incluidos sus proveedores inactivos.

#### Scenario: Consulta con permiso de lectura
- **WHEN** una persona con acceso de lectura selecciona un proveedor activo o inactivo desde el listado
- **THEN** la ficha SHALL mostrar sus datos, notas registradas y adjuntos históricos autorizados

#### Scenario: Identificador inválido o fuera de la empresa activa
- **WHEN** una persona abre una ficha con un identificador inválido, inexistente o ajeno
- **THEN** la ficha SHALL responder con el estado de página no encontrada sin revelar datos ni documentos

### Requirement: Acceso contextual a la ficha del proveedor

El detalle de una orden de compra y la sección Proveedores del producto SHALL enlazar con la ficha del proveedor asociado cuando el usuario tenga permiso de lectura de proveedores y la relación corresponda a su empresa activa.

#### Scenario: Proveedor inactivo o con nombre compartido
- **WHEN** una persona abre el enlace a un proveedor asociado desde una orden o un producto y el proveedor está inactivo o comparte nombre con otro
- **THEN** la ficha SHALL mostrar el registro exacto de la relación, incluido su estado y los datos autorizados

### Requirement: Acceso al historial de compras desde el proveedor

La ficha de un proveedor activo o inactivo SHALL ofrecer acceso a sus órdenes de compra a personas con permiso `READ_ORDER`. El enlace MUST identificar al proveedor exacto.

#### Scenario: Revisar órdenes relacionadas

- **WHEN** una persona autorizada consulta la ficha del proveedor
- **THEN** «Ver órdenes de compra» SHALL abrir el historial de ese proveedor dentro de la empresa activa.
