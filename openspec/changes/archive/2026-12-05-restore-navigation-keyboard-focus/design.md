## Context

La cabecera gobierna el panel móvil desde fuera de la hoja. El cierre de la hoja necesita una referencia al disparador para recuperar el foco. En escritorio, el desplazamiento CSS conserva el contenido lateral en el árbol de interacción.

## Goals / Non-Goals

- Mantener un recorrido de teclado continuo y etiquetas acordes al idioma de la aplicación.

## Decisions

- Relacionar el disparador con su panel mediante un identificador estable y comunicar el estado con `aria-expanded`.
- Usar `inert` para la navegación desplazada fuera de pantalla. Enfocar el disparador si se contrae mientras el foco permanece dentro del panel.
- Recuperar el foco al desmontar la hoja móvil si el foco quedó en el documento. Conservar el foco que ya recibió otro control.
- Definir las etiquetas traducidas en los componentes reutilizados y respetar las etiquetas específicas de sus consumidores.

## Risks / Trade-offs

- La restauración del foco depende de que el disparador siga montado al cerrar la hoja.
