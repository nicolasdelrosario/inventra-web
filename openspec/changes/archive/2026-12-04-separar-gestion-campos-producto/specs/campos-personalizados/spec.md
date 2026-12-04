## ADDED Requirements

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
