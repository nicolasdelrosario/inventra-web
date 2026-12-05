## ADDED Requirements

### Requirement: Preferencia de navegación de escritorio

El panel SHALL aplicar desde el primer render la última preferencia de expansión vigente de la navegación de escritorio en el navegador.

#### Scenario: Recargar con la navegación contraída

- **WHEN** la persona contrae la navegación en escritorio y recarga una página protegida antes de que venza la preferencia
- **THEN** la navegación SHALL permanecer contraída y el disparador SHALL anunciar ese estado.

#### Scenario: Recargar después de expandir la navegación

- **WHEN** la persona expande la navegación y vuelve a cargar una página protegida
- **THEN** la navegación SHALL aparecer expandida.

#### Scenario: Abrir el panel en móvil

- **WHEN** la persona carga el panel con un ancho de pantalla móvil
- **THEN** la navegación SHALL empezar cerrada y SHALL poder abrirse con el disparador.
