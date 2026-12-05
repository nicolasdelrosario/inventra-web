## ADDED Requirements

### Requirement: Hidratación de las rutas protegidas

El panel SHALL conservar el HTML inicial del contenido de la ruta mientras el navegador activa sus controles.

#### Scenario: Carga directa de Stock o Lotes

- **WHEN** una persona autenticada abre directamente o recarga Stock o Lotes
- **THEN** los controles de la página SHALL quedar operativos sin un error de hidratación que descarte el HTML inicial.
