## ADDED Requirements

### Requirement: Carga recuperable de opciones en el formulario de variantes

Las hojas de alta y edición de variantes SHALL distinguir una consulta pendiente, una consulta fallida y una respuesta sin opciones. Mientras no haya una consulta válida o la consulta haya fallado, MUST impedir el envío por botón o teclado.

#### Scenario: Recuperar una consulta fallida

- **WHEN** una persona escribe en la hoja y falla la consulta de opciones
- **THEN** la hoja SHALL mostrar el error y ofrecer un reintento desde la misma sección. Una respuesta válida SHALL habilitar el envío y mostrar las opciones devueltas sin perder los campos escritos.

#### Scenario: Producto sin opciones

- **WHEN** la consulta devuelve una lista vacía válida
- **THEN** la hoja SHALL permitir guardar con las reglas habituales del producto.
