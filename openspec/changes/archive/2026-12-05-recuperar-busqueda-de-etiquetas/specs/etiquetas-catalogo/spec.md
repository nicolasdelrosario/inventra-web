## ADDED Requirements

### Requirement: Recuperación de búsquedas de etiquetas

El selector de etiquetas de productos y categorías SHALL distinguir carga, error y ausencia de coincidencias. Durante un fallo SHALL mantener el texto de búsqueda y las asociaciones locales.

#### Scenario: Fallo al buscar etiquetas activas

- **WHEN** falla la consulta de etiquetas mientras el selector está abierto
- **THEN** el selector SHALL mostrar el error y ofrecer reintentar con la misma búsqueda. Al activar el reintento SHALL devolver el foco al buscador y mostrar el estado de carga hasta que termine la consulta.

#### Scenario: Abrir el selector justo después de abrir la edición de categoría

- **WHEN** la persona abre la edición desde el menú de fila y navega al selector de etiquetas
- **THEN** el cierre del menú de fila MUST mantener el foco dentro de la hoja y permitir continuar con el selector.
