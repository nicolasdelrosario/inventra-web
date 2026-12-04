## ADDED Requirements

### Requirement: Fechas operativas estables

El sistema SHALL mostrar los instantes de las vistas operativas en `America/Lima`, salvo las vistas con una zona explícita en su especificación. Los calendarios SHALL usar las etiquetas en español y presentar el día seleccionado de forma estable.

#### Scenario: Servidor y navegador en zonas distintas

- **WHEN** se abre una tabla con instantes cercanos a medianoche desde una zona distinta a la del servidor
- **THEN** la tabla muestra el mismo día y hora de Lima antes y después de la hidratación
