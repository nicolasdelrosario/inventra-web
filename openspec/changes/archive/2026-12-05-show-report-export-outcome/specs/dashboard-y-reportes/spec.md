## ADDED Requirements

### Requirement: Resultado de la exportación del reporte

Al activar la exportación, la página SHALL indicar el progreso y el resultado de la descarga cerca del enlace. El control SHALL evitar solicitudes repetidas mientras prepara el CSV. La interfaz MUST anunciar el truncamiento efectivo y conservar el reporte al informar un fallo.

#### Scenario: Exportación truncada

- **WHEN** la consulta de exportación supera el límite de filas
- **THEN** el navegador SHALL descargar el CSV con el nombre devuelto por el servidor y la página SHALL indicar cuántas filas incluye el archivo.

#### Scenario: Fallo recuperable de exportación

- **WHEN** la solicitud de descarga falla
- **THEN** la página SHALL informar el problema y dejar disponible el enlace para reintentar.
