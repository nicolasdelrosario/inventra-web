## ADDED Requirements

### Requirement: Desplazamiento accesible de tablas anchas

Los listados y reportes con columnas fuera de vista MUST contener el desplazamiento horizontal dentro de la tabla. La región SHALL mostrar una indicación de desplazamiento, tener un nombre accesible y recibir foco visible al navegar con Tab.

#### Scenario: Recorrer columnas con teclado

- **WHEN** una persona enfoca una región de tabla que desborda
- **THEN** SHALL poder recorrer las columnas con las flechas izquierda y derecha. Tab SHALL seguir pasando a los controles de la tabla.

#### Scenario: Todas las columnas caben

- **WHEN** el contenido cabe en el ancho disponible, incluso después de redimensionar la ventana u ocultar columnas
- **THEN** el contenedor MUST omitir el aviso y la parada de foco de desplazamiento.

#### Scenario: Contenido de reportes y listados en móvil

- **WHEN** una tabla desborda en una pantalla estrecha
- **THEN** las columnas SHALL seguir siendo alcanzables dentro del contenedor y la página MUST ajustarse al ancho disponible.
