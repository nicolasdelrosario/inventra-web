## MODIFIED Requirements

### Requirement: Resultado de la exportación del reporte

Al activar la exportación, la página SHALL indicar el progreso y el resultado de la descarga cerca del enlace. El control SHALL evitar solicitudes repetidas mientras prepara el CSV. La interfaz MUST anunciar el truncamiento efectivo y conservar el reporte al informar un fallo.

#### Scenario: Exportación truncada

- **WHEN** la consulta de exportación supera el límite de filas
- **THEN** el navegador SHALL descargar el CSV con el nombre devuelto por el servidor y la página SHALL indicar cuántas filas incluye el archivo.

#### Scenario: Fallo recuperable de exportación

- **WHEN** la solicitud de descarga falla
- **THEN** la página SHALL informar el problema y dejar disponible el enlace para reintentar.

#### Scenario: La sesión cambia durante la preparación del reporte

- **WHEN** se activa la descarga interactiva de un reporte y otra pestaña cambia la sesión antes de recibir el archivo
- **THEN** la interfaz MUST comprobar el contexto vigente antes de entregar el CSV, omitir la descarga e informar del cambio si la sesión, la empresa o el rol difieren

#### Scenario: Se aplica otra consulta durante la preparación

- **WHEN** una persona aplica otra consulta o abandona los resultados antes de que comience la descarga
- **THEN** la interfaz SHALL cancelar la preparación, omitir la descarga anterior y permitir la exportación de la consulta nueva cuando sus resultados estén visibles.

#### Scenario: Se cambia de página con la misma consulta aplicada

- **WHEN** una persona navega a otra página de las mismas coincidencias mientras se prepara el CSV
- **THEN** la descarga SHALL continuar y conservar el rango de la consulta aplicada.
