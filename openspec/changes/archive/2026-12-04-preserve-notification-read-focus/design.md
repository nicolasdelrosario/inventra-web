## Context

La actualización de React reemplaza controles al cambiar el estado de lectura. «Sin leer» quita las filas leídas, y la lectura colectiva quita su botón cuando el contador llega a cero.

## Goals / Non-Goals

- Mantener un punto de navegación desde el que se pueda seguir usando el teclado después de actualizar la lista.
- Anunciar el resultado y mantener la actualización del contador vigente.

## Decisions

- Indicar el guardado con `aria-disabled` y bloquear la repetición en el controlador del botón. El botón conserva el foco durante la solicitud. [Atributo aria-disabled](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-disabled)
- Registrar el destino al confirmar la lectura si el botón aún tiene foco. Al actualizar la lista, enfocar el enlace si la alerta sigue visible o usar el filtro seleccionado o la sección de alertas.
- En caso de conflicto, enfocar el contexto estable y actualizar el listado. En caso de error recuperable, conservar el foco para reintentar.

## Risks / Trade-offs

- En «Sin leer», la navegación se retoma desde el filtro seleccionado, que permanece disponible aunque se agote la página.
