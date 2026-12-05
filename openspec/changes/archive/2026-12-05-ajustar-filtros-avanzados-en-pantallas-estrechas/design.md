## Context

El campo, el operador, el valor y las acciones usan tamaños pensados para una fila de escritorio. El panel puede ser más estrecho que esa fila.

## Decisions

- Medir el espacio del propio panel con una consulta de contenedor. Apilar los controles en anchos reducidos y conservar una fila por condición cuando hay espacio.
- Limitar el panel al espacio visible. Las condiciones se desplazan verticalmente cuando se acumulan y las acciones de añadir y quitar quedan a la vista.
- Conservar el orden de foco y las primitivas actuales de selección y reordenamiento. Mostrar «Y» y «O» para los valores internos `and` y `or`.
- Confirmar el orden usando los eventos de la operación de arrastre. El sensor de teclado cancela el comportamiento nativo de la tecla de activación antes de emitir esos eventos. Registrar el botón habilitado como activador para que el sensor pueda restaurarle el foco.
