## MODIFIED Requirements

### Requirement: Exportación coherente

El sistema SHALL exportar el mismo conjunto de filas filtradas y autorizadas que presenta el reporte, reutilizando las reglas de `corregir-filtros-y-exportacion`. Los formatos admitidos SHALL seguir las capacidades aprobadas de exportación. Los importes monetarios, si se incorporan, SHALL expresarse en céntimos.

#### Scenario: Exportar reporte filtrado

- **WHEN** un usuario autorizado exporta un reporte con filtros activos
- **THEN** el archivo SHALL contener los mismos registros filtrados y autorizados de la empresa activa

#### Scenario: Intento de exportación cruzada

- **WHEN** una petición de exportación incluye un filtro de otra empresa
- **THEN** el servidor SHALL impedir que el archivo contenga datos ajenos

#### Scenario: Descargar desde el reporte

- **WHEN** se muestra un reporte y el usuario activa el enlace de exportación
- **THEN** el navegador SHALL solicitar el CSV solo al activar el enlace y la página del reporte SHALL seguir abierta
