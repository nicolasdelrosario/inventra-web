## ADDED Requirements
### Requirement: Páginas públicas sin desbordamiento horizontal
Las páginas públicas de portada y legales MUST evitar el desbordamiento horizontal y mantener sus enlaces dentro del viewport en tamaños móviles.

#### Scenario: Pantalla móvil estrecha
- **WHEN** una persona visita `/`, `/terminos` o `/privacidad` en un viewport de 320px o 390px
- **THEN** el ancho de documento no supera el ancho visible y los enlaces permanecen visibles y utilizables.

#### Scenario: Viewport mediano o de escritorio
- **WHEN** una persona visita esas rutas a 768px o en desktop
- **THEN** el contenido conserva el layout existente sin desbordamiento horizontal.
