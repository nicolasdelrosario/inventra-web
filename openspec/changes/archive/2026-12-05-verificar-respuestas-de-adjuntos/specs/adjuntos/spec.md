## ADDED Requirements

### Requirement: Verificación de respuestas para adjuntos históricos

La ficha SHALL validar los metadatos antes de mostrarlos y confirmar que la respuesta de descarga corresponde al archivo solicitado. El servidor MUST comprobar que los bytes leídos del almacenamiento coinciden con la longitud declarada cuando está disponible.

#### Scenario: Listado con formato inesperado

- **WHEN** la ficha recibe un listado que no contiene metadatos válidos
- **THEN** SHALL conservar disponible la ficha y ofrecer reintentar la consulta

#### Scenario: La descarga no se puede confirmar

- **WHEN** el almacenamiento devuelve un cuerpo de longitud distinta a la declarada o el navegador recibe una respuesta que no confirma el archivo solicitado
- **THEN** el sistema MUST impedir la descarga y la ficha SHALL conservar disponible el reintento en la fila del archivo
