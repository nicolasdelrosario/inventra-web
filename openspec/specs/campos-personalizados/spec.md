# campos-personalizados Specification

## Purpose

Permite que cada empresa defina campos adicionales y sus valores para entidades aprobadas, manteniendo validación y aislamiento sin imponer un modelo de datos prematuro.

## Requirements

### Requirement: Definiciones y valores aislados por empresa
El sistema SHALL permitir a administradores definir campos personalizados opcionales para productos de su empresa y asociar valores validados en servidor. Los tipos admitidos SHALL ser texto, número, fecha y booleano. Las definiciones y valores SHALL estar aislados por tenant.

#### Scenario: Definición y valor dentro del tenant
- **WHEN** un usuario autorizado crea una definición y guarda un valor en una entidad admitida de su empresa
- **THEN** el sistema SHALL validar ambos en servidor y conservar la asociación en esa empresa

#### Scenario: Acceso cruzado a campo personalizado
- **WHEN** un usuario intenta leer o modificar una definición o valor de otra empresa
- **THEN** el servidor SHALL denegar la operación sin exponer ni cambiar los datos

#### Scenario: Campo opcional de tipo admitido
- **WHEN** un administrador crea para un producto un campo opcional de tipo texto, número, fecha o booleano
- **THEN** el sistema SHALL aceptar la definición y validar los valores conforme al tipo seleccionado

#### Scenario: Usuario sin rol de administrador
- **WHEN** un usuario que no es administrador intenta crear o modificar una definición
- **THEN** el servidor SHALL denegar la operación sin cambiar la definición

### Requirement: Compatibilidad de datos al cambiar definiciones
El sistema SHALL impedir cambiar el tipo de una definición. SHALL impedir eliminar una definición mientras tenga valores asociados y conservar dichos valores.

#### Scenario: Cambio de tipo
- **WHEN** un administrador intenta cambiar el tipo de una definición
- **THEN** el sistema SHALL rechazar la operación y conservar el tipo original

#### Scenario: Borrado con valores existentes
- **WHEN** un administrador intenta eliminar una definición que tiene valores asociados
- **THEN** el sistema SHALL rechazar la operación y conservar la definición y todos sus valores

### Requirement: Edición de valores en el formulario de producto
El formulario SHALL mantener cada cambio de campo personalizado visible y conservar los valores de los demás campos. SHALL mostrar junto al campo el error de un valor inválido y bloquear el guardado hasta que se corrija.

#### Scenario: Editar campos de distintos tipos
- **WHEN** una persona autorizada cambia campos personalizados de texto, número, fecha o booleano y guarda el producto
- **THEN** los controles SHALL mostrar cada cambio y el sistema SHALL guardar todos los valores válidos según su tipo, incluidos el cero y el booleano falso

#### Scenario: Corregir un valor inválido
- **WHEN** una persona ingresa un valor numérico incompleto o inválido
- **THEN** el formulario SHALL conservar el borrador, mostrar el error en el campo y permitir corregirlo antes de enviar el producto

#### Scenario: Quitar un valor o cancelar la edición
- **WHEN** una persona quita explícitamente un valor y guarda, o cancela una edición y vuelve a abrir el formulario
- **THEN** el sistema SHALL aplicar el borrado al guardar y SHALL cargar los valores persistidos al reabrir la edición tras cancelar

#### Scenario: Editar otro producto desde el listado
- **WHEN** una persona cierra la edición de un producto y abre la edición de otra fila
- **THEN** el formulario SHALL iniciar con los valores guardados del producto elegido

### Requirement: Carga de valores donde se usan
La ficha de producto SHALL mostrar los valores guardados a quienes pueden consultarla. En el listado, la carga de valores personalizados SHALL limitarse al uso del formulario de edición de los productos de la página. Cuando la consulta se realiza para solo lectura o exportación, SHALL omitir la consulta de estos valores.

#### Scenario: Listado editable
- **WHEN** una persona con permiso de edición abre el listado y edita un producto
- **THEN** el formulario SHALL mostrar los valores de ese producto de la empresa activa, conservando el texto vacío, el número cero y el booleano falso

#### Scenario: Listado de solo lectura o exportación
- **WHEN** una persona abre el listado sin permiso de edición o exporta los resultados del catálogo
- **THEN** la consulta SHALL conservar los productos filtrados, sus columnas y sus etiquetas omitiendo los valores personalizados del formulario

### Requirement: Administración de definiciones separada de la edición del producto
La hoja de producto SHALL ofrecer a las personas con permiso de administrar campos un panel plegable para crear, renombrar y eliminar definiciones. Los formularios de ese panel SHALL operar de forma independiente del guardado del producto.

#### Scenario: Administrar con el teclado
- **WHEN** una persona abre el panel, escribe un nombre y pulsa Enter en un formulario de administración
- **THEN** se SHALL enviar únicamente la operación de definición correspondiente, preservando el borrador del producto

#### Scenario: Administrar a 320 px
- **WHEN** una persona abre el panel en una pantalla de 320 px
- **THEN** los campos SHALL tener etiquetas en español, las acciones SHALL identificar su definición y todos los controles SHALL quedar operables sin desplazamiento horizontal

#### Scenario: Resultado de una operación
- **WHEN** se envía una creación, un cambio de nombre o una eliminación
- **THEN** se SHALL impedir otra operación mientras se resuelve, comunicar el resultado y, si hay un error, conservar los datos introducidos para poder corregirlos o reintentar

#### Scenario: Eliminar una definición con un valor en el borrador
- **WHEN** se elimina una definición sin valores guardados que tenía un valor escrito en el borrador del producto
- **THEN** se SHALL quitar del borrador únicamente el valor de esa definición y el resto del producto SHALL poder guardarse

### Requirement: Conservación de valores intactos al guardar un producto

El formulario SHALL enviar solo los campos personalizados cuyo valor cambió. El servidor MUST conservar los valores omitidos y tratar las distintas escrituras de un mismo UUID como la misma referencia.

#### Scenario: Cambios simultáneos en campos distintos

- **WHEN** una sesión guarda un valor y otra guarda una edición abierta antes que dejó ese campo intacto
- **THEN** el sistema SHALL conservar el valor de la primera edición y guardar los cambios de la segunda

#### Scenario: Usar distintas escrituras del identificador

- **WHEN** se envía un valor usando el UUID de su definición con distinta capitalización
- **THEN** el servidor SHALL aplicar el valor a la misma definición de la empresa
- **AND** si la solicitud contiene el mismo UUID con distintas escrituras, SHALL rechazarla sin guardar cambios

### Requirement: Recuperación del borrador al retirar una definición

Si se intenta guardar un valor para una definición que ya no está disponible, la API SHALL responder con un conflicto sin modificar el producto ni sus valores. La interfaz SHALL ofrecer corregir el borrador después de consultar las definiciones vigentes.

#### Scenario: Otra sesión elimina una definición antes de que se guarde su primer valor

- **WHEN** se intenta guardar un borrador que contiene un valor para esa definición
- **THEN** la hoja SHALL permitir quitar solo los valores de las definiciones retiradas y guardar las demás ediciones
