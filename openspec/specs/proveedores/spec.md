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

La interfaz y la API SHALL aplicar las mismas reglas al crear o editar. El nombre MUST contener texto tras recortar los extremos. RUC, contacto, correo, teléfono, dirección y notas SHALL guardar valores vacíos o de solo espacios como `null`. Los valores informados de RUC, correo y teléfono MUST cumplir su formato después del recorte.

#### Scenario: Desactivar un proveedor sin RUC

- **WHEN** una persona edita y desactiva un proveedor cuyo RUC está vacío
- **THEN** la hoja SHALL permitir guardar el estado y conservar los vínculos del proveedor.

#### Scenario: Enviar un nombre sin contenido

- **WHEN** una persona intenta crear o editar un proveedor con un nombre vacío o de solo espacios
- **THEN** la solicitud MUST rechazarse sin guardar cambios.

#### Scenario: Pegar datos con espacios en los extremos

- **WHEN** una persona guarda un proveedor con RUC, correo o teléfono válidos rodeados de espacios
- **THEN** esos valores SHALL guardarse recortados.

#### Scenario: Omitir un campo opcional al editar mediante la API

- **WHEN** una solicitud de edición omite un campo opcional
- **THEN** la API SHALL conservar el valor de ese campo.

### Requirement: Corrección de campos en la hoja de proveedor

Las acciones de la hoja SHALL permanecer accesibles mientras se desplazan los campos. Un envío inválido SHALL conservar los valores ingresados, asociar los mensajes a sus campos y enfocar el primer control que requiere corrección.

#### Scenario: Corregir el formulario después del envío

- **WHEN** se intenta enviar una hoja con uno o más campos inválidos
- **THEN** la hoja SHALL permanecer abierta con los valores ingresados, asociar el mensaje a cada campo inválido y enfocar el primero.

#### Scenario: El servidor rechaza un alta o una edición

- **WHEN** el servidor rechaza el guardado de un proveedor
- **THEN** la hoja SHALL conservar los datos y enfocar el error junto a las acciones para permitir la corrección o el reintento.

#### Scenario: La conexión se interrumpe durante el guardado

- **WHEN** el cliente queda sin respuesta del servidor
- **THEN** la hoja SHALL mantener los datos y comunicar que el resultado sigue pendiente de confirmación. En un alta, SHALL ofrecer volver al listado actualizado para comprobar si se creó el proveedor.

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

### Requirement: Precio y plazo del proveedor de producto

El precio asociado SHALL mostrarse en soles y persistirse como céntimos enteros no negativos. El plazo SHALL expresarse en días enteros no negativos. Ambos datos SHALL admitir ausencia y respetar el rango de sus columnas. La API SHALL validar estas reglas para escrituras autorizadas de la empresa activa.

#### Scenario: Guardar un precio con decimales

- **WHEN** una persona escribe un precio en soles con hasta dos decimales en el alta o la edición
- **THEN** la hoja SHALL guardar los céntimos exactos y volver a mostrar ese importe en soles.

#### Scenario: Editar un vínculo con un precio ausente

- **WHEN** una persona cambia otro dato de un vínculo sin precio registrado
- **THEN** el precio SHALL seguir ausente. Un precio de cero SHALL mostrarse como un importe registrado.

#### Scenario: Omitir o borrar un campo opcional

- **WHEN** una solicitud de edición omite un campo opcional o lo envía como `null`
- **THEN** la API SHALL conservar el valor omitido o borrar el campo indicado con `null`.

#### Scenario: Corregir un valor inválido

- **WHEN** una persona envía un precio fraccionario en céntimos por API o un plazo que excede el rango de su columna
- **THEN** la solicitud MUST rechazarse y conservar los datos persistidos. La hoja SHALL presentar errores de formato y rango en sus campos al enviar.

### Requirement: Selección y unicidad del proveedor de producto

La ficha SHALL ofrecer proveedores activos de la empresa activa que aún puedan vincularse al producto. La consulta MUST exigir `UPDATE_PRODUCT` y `READ_SUPPLIER`. Las escrituras MUST preservar un solo vínculo por producto y proveedor y responder con un conflicto ante un duplicado.

#### Scenario: Opciones disponibles con varios vínculos

- **WHEN** una persona abre la hoja de alta de proveedor de producto
- **THEN** el selector SHALL incluir únicamente proveedores elegibles, independientemente de la página o los filtros de la tabla de vínculos.

#### Scenario: Ediciones concurrentes o repetidas

- **WHEN** dos solicitudes intentan crear el mismo vínculo o se intenta cambiar un vínculo a un proveedor ya asociado
- **THEN** la API SHALL devolver HTTP 409 para la escritura duplicada y conservar los vínculos válidos.

#### Scenario: Reintentar con una selección disponible

- **WHEN** la consulta de opciones falla o el proveedor elegido se vincula desde otra sesión antes de guardar
- **THEN** la hoja SHALL permitir volver a consultar, informar si se agotan las opciones y conservar los demás campos ingresados.

### Requirement: Disponibilidad del proveedor en vínculos con productos

Una asignación nueva o un cambio de proveedor MUST utilizar un proveedor activo de la empresa. Los vínculos anteriores SHALL conservarse si el proveedor se desactiva. La interfaz SHALL señalar su estado y permitir editar las condiciones del vínculo.

#### Scenario: Desactivar un proveedor entre selección y guardado

- **WHEN** se guarda un vínculo nuevo o se reasigna uno después de que se desactivó el proveedor elegido
- **THEN** el servidor SHALL devolver un conflicto sin alterar el vínculo anterior
- **AND** la hoja de alta SHALL actualizar los proveedores disponibles y conservar las demás condiciones ingresadas

#### Scenario: Editar condiciones tras desactivar el proveedor

- **WHEN** una persona modifica el precio, el plazo o el SKU de una asociación existente
- **THEN** la hoja SHALL indicar si el proveedor está inactivo y el servidor SHALL guardar los cambios manteniendo el proveedor asociado

#### Scenario: Cambiar condiciones mientras se reasigna un proveedor

- **WHEN** otra sesión reasigna el proveedor y después se envía una edición que solo indica condiciones comerciales
- **THEN** la edición SHALL actualizar dichas condiciones y conservar la reasignación vigente

#### Scenario: Volver a editar después de guardar las condiciones

- **WHEN** se vuelve a abrir una edición después de que se confirme el guardado
- **THEN** la hoja SHALL cargar las condiciones actualizadas del vínculo

### Requirement: Continuidad de la edición desde el listado de proveedores

La hoja SHALL identificar al proveedor seleccionado y explicar el efecto de su estado. Al cerrar, la acción de su fila SHALL recuperar el foco si continúa visible.

#### Scenario: Cancelar y editar otra fila

- **WHEN** una persona cancela un borrador y abre la edición de otro proveedor con teclado o puntero
- **THEN** la segunda hoja SHALL mostrar los datos de su proveedor y la tabla SHALL seguir disponible al cerrarla
