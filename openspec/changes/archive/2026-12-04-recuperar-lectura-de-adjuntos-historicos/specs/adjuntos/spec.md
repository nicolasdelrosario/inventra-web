## ADDED Requirements

### Requirement: Consulta recuperable de adjuntos históricos

La sección de adjuntos SHALL mostrar el resultado o el estado de carga de la entidad activa. Los fallos temporales de consulta o descarga SHALL permitir un reintento desde la misma ficha. Los controles de descarga SHALL identificar el archivo y la sesión de demostración SHALL omitir la sección y su consulta.

#### Scenario: Fallo temporal del listado
- **WHEN** la consulta de adjuntos falla y la persona la reintenta
- **THEN** la ficha SHALL mostrar el resultado actualizado de la misma entidad cuando el servicio vuelva a responder

#### Scenario: Fallo temporal de una descarga
- **WHEN** falla una descarga de un archivo histórico
- **THEN** la ficha SHALL mostrar el error, conservar visible la lista y permitir descargar el archivo autorizado al reintentar con éxito

#### Scenario: Abrir una ficha en la demo
- **WHEN** se abre una ficha desde un espacio de demostración
- **THEN** la ficha SHALL omitir la sección y la consulta de adjuntos históricos
