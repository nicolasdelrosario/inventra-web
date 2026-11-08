## MODIFIED Requirements

### Requirement: Dashboard de inventario

El sistema SHALL presentar el total de productos y almacenes del tenant (incluidos los inactivos), el conteo de alertas activas y la cantidad de productos activos cuyo stock está por debajo del mínimo global configurado, usando exclusivamente datos del tenant activo. La fórmula y semántica de valoración del inventario quedan pendientes de acuerdo y esa métrica SHALL omitirse mientras tanto. El conteo de alertas activas SHALL corresponder al resultado de reconciliación realizado para la lectura del dashboard y SHALL respetar los permisos de lectura de alertas.

#### Scenario: Métricas acordadas del dashboard
- **WHEN** un usuario autorizado consulta el dashboard de su empresa
- **THEN** el sistema SHALL mostrar los totales de productos y almacenes (incluidos los inactivos), alertas activas reconciliadas y productos activos por debajo de su mínimo global configurado

#### Scenario: Métrica dentro del tenant
- **WHEN** un usuario autorizado consulta el dashboard de su empresa
- **THEN** el sistema SHALL calcular cada métrica aprobada usando exclusivamente datos de esa empresa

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
