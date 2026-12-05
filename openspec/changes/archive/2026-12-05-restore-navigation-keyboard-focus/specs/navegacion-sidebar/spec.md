## ADDED Requirements

### Requirement: Foco del panel lateral

El disparador de navegación SHALL anunciar si el panel está expandido. La navegación desplazada fuera de la vista en escritorio MUST quedar fuera del recorrido de teclado. Si al cerrar el panel se pierde el foco, SHALL recuperarse en el disparador disponible.

#### Scenario: Contraer desde el escritorio

- **WHEN** se contrae la navegación mientras el foco está en uno de sus controles
- **THEN** el foco SHALL pasar al disparador y Tab SHALL omitir el panel desplazado fuera de la vista.

#### Scenario: Cerrar con Escape en móvil

- **WHEN** se cierra el panel móvil con Escape o el control «Cerrar navegación»
- **THEN** el disparador SHALL volver a recibir el foco y anunciar el panel contraído.
