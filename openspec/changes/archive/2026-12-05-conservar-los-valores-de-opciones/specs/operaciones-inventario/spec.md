## ADDED Requirements

### Requirement: Conservación de los valores al guardar una opción

Las hojas de alta y edición SHALL incorporar al guardar un valor escrito en el campo, recortando espacios y conservando una sola copia si ya está en la lista. Los controles para agregar o quitar valores SHALL tener nombres accesibles. El formulario SHALL permitir leer los valores y mensajes y acceder a sus acciones a 320 px sin desplazamiento horizontal.

#### Scenario: Guardar con un valor pendiente de incorporar

- **WHEN** la persona guarda mientras tiene texto en «Nuevo valor»
- **THEN** el formulario SHALL enviar ese valor junto con los demás y SHALL conservarlo en el borrador si falla el guardado.

#### Scenario: Quitar un valor referido por una variante

- **WHEN** se intenta quitar un valor que aún tiene una referencia de variante
- **THEN** el servidor SHALL conservar la opción, sus valores y referencias. La hoja SHALL indicar los valores afectados y permitir corregir el borrador y volver a guardar.

### Requirement: Control de revisión al editar una opción

La hoja de edición SHALL enviar la revisión de la opción que se mostró al abrirse. La API MUST verificar el permiso y la empresa antes de guardar y SHALL comprobar la revisión y cambiarla dentro de la transacción. La API SHALL aceptar las solicitudes anteriores que omiten la revisión.

#### Scenario: Guardar dos listas distintas desde una misma revisión

- **WHEN** dos solicitudes autorizadas intentan guardar nombres o valores distintos de la misma opción con la misma revisión inicial
- **THEN** el primer guardado en adquirir el bloqueo SHALL poder aplicar los cambios y el segundo SHALL recibir HTTP 409 sin revertir ni recrear los valores guardados.

#### Scenario: Comparar la opción guardada con el borrador

- **WHEN** la hoja recibe un conflicto de revisión
- **THEN** SHALL conservar el borrador, impedir reenviar la revisión rechazada y ofrecer abrir la sección Opciones en otra pestaña. Si «Guardar» tiene el foco, el enlace SHALL recibirlo.
