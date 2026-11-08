## Purpose

Ofrece una vista resumida y reportes exportables del inventario a partir de datos consistentes, filtrados y aislados por empresa.

## Requirements

### Requirement: Dashboard de inventario

El sistema SHALL presentar el total de productos y almacenes del tenant (incluidos los inactivos), el conteo de alertas activas reconciliadas para la lectura y la cantidad de productos activos cuyo stock está por debajo del mínimo global configurado, usando exclusivamente datos del tenant activo. El conteo de alertas SHALL respetar los permisos de lectura; si el usuario no tiene permiso, el dashboard SHALL omitir esa métrica. La fórmula y semántica de valoración del inventario quedan pendientes de acuerdo y esa métrica SHALL omitirse mientras tanto.

#### Scenario: Métrica dentro del tenant

- **WHEN** un usuario autorizado consulta el dashboard de su empresa
- **THEN** el sistema SHALL calcular cada métrica aprobada usando exclusivamente datos de esa empresa

#### Scenario: Métricas acordadas del dashboard

- **WHEN** un usuario autorizado consulta el dashboard de su empresa
- **THEN** el sistema SHALL mostrar los totales de productos y almacenes (incluidos los inactivos), alertas activas reconciliadas y productos activos por debajo de su mínimo global configurado

#### Scenario: Conteos totales incluyen registros inactivos

- **WHEN** el tenant tiene productos o almacenes inactivos
- **THEN** los totales del dashboard SHALL incluir esos productos y almacenes, mientras la métrica de stock bajo SHALL conservar únicamente productos activos

#### Scenario: Mínimo global de stock

- **WHEN** el stock de un producto se compara con el mínimo configurado para ese producto
- **THEN** el sistema SHALL contar un producto activo como stock bajo solo cuando su stock total relevante sea menor que ese mínimo, sin sustituirlo por mínimos específicos de almacén

#### Scenario: Fórmula de valor no aprobada

- **WHEN** se consulta el dashboard antes de acordar la fórmula de valor del inventario
- **THEN** el sistema SHALL omitir esa métrica y no SHALL presentar un cálculo arbitrario como valor oficial

#### Scenario: Usuario sin permiso de alertas

- **WHEN** un usuario consulta el dashboard sin permiso para leer alertas
- **THEN** el sistema SHALL omitir la métrica de alertas y SHALL mantener las demás métricas dentro del tenant activo

#### Scenario: Alertas de otro tenant

- **WHEN** el dashboard del tenant activo se consulta mientras otro tenant tiene alertas activas
- **THEN** el conteo SHALL incluir exclusivamente las alertas activas reconciliadas del tenant activo

### Requirement: Reportes de inventario filtrables

El sistema SHALL ofrecer reportes aprobados de stock actual, movimientos, inventario por almacén, inventario por categoría y stock bajo. Las consultas SHALL aceptar filtros de fechas, almacén y producto donde sean pertinentes, aplicar los mismos filtros a los resultados y respetar el aislamiento de tenant. Los filtros de fecha de movimientos SHALL interpretar las fechas como días calendario UTC, incluyendo desde las 00:00:00 UTC de `from` e incluyendo todo `to` mediante un límite superior exclusivo a las 00:00:00 UTC del día siguiente.

#### Scenario: Filtrar reporte

- **WHEN** un usuario autorizado solicita un reporte con fechas, almacén o producto
- **THEN** el sistema SHALL devolver únicamente filas que coincidan con todos los filtros aplicables y pertenezcan a su empresa

#### Scenario: Fechas UTC del reporte de movimientos

- **WHEN** un usuario solicita movimientos para un rango de fechas
- **THEN** el sistema SHALL incluir el instante inicial UTC y el último instante del día final, SHALL excluir el instante previo al inicio y el instante de las 00:00 UTC del día siguiente, independientemente de la zona horaria del servidor

#### Scenario: Coherencia con inventario

- **WHEN** un reporte muestra existencias o movimientos
- **THEN** sus cantidades SHALL ser consistentes con las operaciones de inventario y el kardex registrados, sin inventar métricas financieras

#### Scenario: Filtro hacia otra empresa

- **WHEN** el filtro referencia un almacén o producto de otro tenant
- **THEN** el servidor SHALL denegar o excluir la referencia sin revelar datos ajenos

### Requirement: Exportación coherente

El sistema SHALL exportar el mismo conjunto de filas filtradas y autorizadas que presenta el reporte, reutilizando las reglas de `corregir-filtros-y-exportacion`. Los formatos admitidos SHALL seguir las capacidades aprobadas de exportación; importes monetarios, si se incorporan, SHALL expresarse en céntimos.

#### Scenario: Exportar reporte filtrado

- **WHEN** un usuario autorizado exporta un reporte con filtros activos
- **THEN** el archivo SHALL contener los mismos registros filtrados y tenant-scoped que la consulta

#### Scenario: Intento de exportación cruzada

- **WHEN** una petición de exportación incluye un filtro de otra empresa
- **THEN** el servidor SHALL impedir que el archivo contenga datos ajenos
