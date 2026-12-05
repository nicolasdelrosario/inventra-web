## ADDED Requirements

### Requirement: Foco visible junto a columnas fijas

Una tabla con desplazamiento horizontal y columnas fijas SHALL mostrar los controles que reciben foco en el espacio libre de la fila. Las celdas fijas SHALL cubrir el contenido que se desplaza debajo.

#### Scenario: Recorrer encabezados con teclado en móvil

- **WHEN** una persona enfoca un control que cabe en la zona libre pero queda cubierto por una columna fija
- **THEN** la tabla SHALL ajustar el desplazamiento horizontal para mostrarlo por completo, conservando el foco y la posición de las columnas fijas.
