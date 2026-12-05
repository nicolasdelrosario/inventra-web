## ADDED Requirements

### Requirement: Foco al alcanzar un límite de paginación

El paginador compartido SHALL conservar el foco del botón activado al llegar a la primera o la última página, exponer que ese botón queda inactivo y anunciar la página visible.

#### Scenario: Activar un botón que alcanza un límite

- **WHEN** una persona navega con el teclado hasta la primera o la última página
- **THEN** el botón usado SHALL conservar el foco y MUST impedir otra navegación en esa dirección
- **AND** los botones inactivos SHALL quedar fuera del orden habitual de tabulación
