## ADDED Requirements

### Requirement: Navegación desde las métricas del resumen

Las métricas de productos, almacenes y alertas activas SHALL enlazar a sus listados de la empresa activa. El enlace de stock bajo SHALL abrir el reporte de stock bajo con permiso para Reportes o las alertas filtradas por stock bajo con permiso de lectura de alertas. Si no existe un destino autorizado, la métrica SHALL seguir siendo legible sin enlace. El conteo, las alertas por stock bajo y el reporte SHALL utilizar la misma condición de stock bajo por producto.

#### Scenario: Acceso a los registros del resumen

- **WHEN** el usuario sigue un enlace de productos, almacenes o alertas activas
- **THEN** la vista SHALL listar registros autorizados de la empresa activa sin aplicar filtros adicionales

#### Scenario: Detalle de los productos con stock bajo

- **WHEN** el usuario sigue el enlace de productos con stock bajo
- **THEN** el sistema SHALL mostrar el reporte de stock bajo si tiene permiso de Reportes o el listado de alertas filtrado por stock bajo si tiene permiso de Alertas
- **AND** el resultado SHALL corresponder a productos activos cuyo inventario agregado está por debajo de su mínimo global

#### Scenario: Métrica sin destino autorizado

- **WHEN** el usuario puede leer la métrica de stock bajo y carece de permiso para ambos destinos
- **THEN** el valor y su etiqueta SHALL mostrarse sin enlace
