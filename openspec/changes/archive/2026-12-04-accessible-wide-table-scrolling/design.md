## Context

Los listados colocan una tabla desplazable dentro de su marco. Los reportes tenían otro contenedor para hacer posible el desplazamiento por teclado.

## Goals / Non-Goals

- Hacer visible cómo acceder a las columnas fuera de vista y ofrecer acceso directo desde el teclado.
- Mostrar la ayuda cuando la tabla tiene contenido y el ancho de sus columnas supera el de la región.
- Conservar la navegación por los encabezados y controles de tabla.

## Decisions

- Medir el ancho del contenedor y de la tabla con un observador de tamaño. La región recibe un nombre contextual cuando tiene desplazamiento. El indicador de foco rodea el marco para que las celdas no lo oculten.
- Usar el desplazamiento nativo con las flechas y mantener el foco en la región durante la lectura.
- Usar el mismo contenedor en listados y reportes. El aviso se sitúa encima de las columnas.

## Risks / Trade-offs

- La indicación depende del ancho medido en el cliente. Se actualiza cuando cambia el espacio disponible o se ocultan columnas.
