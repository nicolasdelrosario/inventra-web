# Design

## Context

Las mutaciones ya serializan escrituras sobre la orden. El formulario reenvía todas sus partidas, por lo que el bloqueo debe comprobar también que la persona revisó la versión vigente.

## Decisions

- Usar `updatedAt` como revisión en ISO con precisión de milisegundos. El servidor la comprueba con la orden bloqueada y la avanza en PostgreSQL al guardar, enviar o cancelar. Cada revisión es posterior a la previa incluso si dos escrituras caen en el mismo milisegundo visible.
- Leer la cabecera, referencias y partidas en una instantánea de solo lectura. Un guardado exitoso entrega la nueva revisión. El formulario conserva la revisión asociada a sus propios datos y cada diálogo captura la revisión al abrirse.
- Devolver un código específico para el conflicto de revisión. El formulario conserva sus valores y el detalle ofrece la versión guardada en otra pestaña para revisar antes de continuar.

## Migration Plan

Desplegar la interfaz con la API. Los clientes envían `expectedUpdatedAt` en el cuerpo de la edición y del envío, y en la consulta de cancelación. La revisión usa la columna existente.
