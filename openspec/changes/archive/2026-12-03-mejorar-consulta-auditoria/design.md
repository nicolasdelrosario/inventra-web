## Context

La pantalla consulta por empresa con un cursor que conserva los microsegundos. La lectura vuelve a aplicar la redacción antes de entregar los eventos al componente.

## Goals / Non-Goals

Localizar, leer y verificar eventos desde la bitácora. La operación conserva los permisos y las reglas de retención y redacción existentes.

## Decisions

- Aplicar entidad, acción e ID exacto antes del límite de paginación. Los enlaces anterior y siguiente conservan esos criterios. Una consulta inválida ofrece un acceso para recuperarse.
- Comprobar en la consulta si el registro tiene detalle accesible en la empresa activa. Mostrar enlaces para productos y movimientos vigentes y para la configuración de la empresa activa. Mantener el evento histórico cuando desaparezca el recurso.
- Mostrar una lista cronológica con etiquetas en español, hora de Lima y detalles desplegables de los valores redactados. Usar un formulario GET y detalles nativos para preservar el uso con teclado y enlaces compartibles.

## Risks / Trade-offs

Los filtros por ID requieren el identificador completo. Los nombres históricos y otros datos redactados siguen fuera de la presentación y de los filtros.
